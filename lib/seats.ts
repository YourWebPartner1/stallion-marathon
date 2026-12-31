import { randomBytes } from "node:crypto";
import { bookableTitles, dayAndTime, NOT_OPEN, publicWorkshops, TIME_TBC, seatPrice, type Session, withYear } from "@/lib/book-slots";
import { esc, rows, shell, type PaidBooking } from "@/lib/booking-email";
import { cashfree, CashfreeError, type CashfreeOrder, type CashfreePayment } from "@/lib/cashfree";
import { istTime, METHODS, unpaidState } from "@/lib/confirm-booking";
import { site } from "@/lib/content";
import { sendMail, teamAddress } from "@/lib/mail";
import { reportError } from "@/lib/monitor";
import { receiptPdf } from "@/lib/receipt";
import { getSeat, listSeats, orderRefunded, saveSeat, type SeatRecord } from "@/lib/store";

/**
 * Workshop seats for people who are not running, paid online (Maya, 30 December 2026).
 * Kept apart from the race bookings, so they never reach the runner list, the BIB numbers
 * or the master sheet. The order number tells them apart: SM-WS-ABC123-1a2b3c.
 */
export const isSeatOrder = (id: string) => /^SM-WS-[A-Z0-9]{6}-[0-9a-f]{6}$/.test(id);
export function newSeatOrder() {
  const ref = `SM-WS-${randomBytes(3).toString("hex").toUpperCase()}`;
  return { ref, orderId: `${ref}-${randomBytes(3).toString("hex")}` };
}

/** The last moment a day ("3 February", "20 March") can be booked: its end, India time. */
const dayOver = (day: string) => Date.now() > Date.parse(`${withYear(day)} 23:59:59 GMT+0530`);

/** The workshops of a booking with their days and times. Bookings before 31 December 2026 have one day and time for all. */
export const sessionsOf = (s: Pick<SeatRecord, "workshops" | "day" | "time" | "sessions">): Session[] => s.sessions ?? s.workshops.map((workshop) => ({ workshop, day: s.day, time: s.time }));

/** "3 February 2027, morning" for all, or each workshop with its own when they differ. */
export function seatWhen(s: SeatRecord) {
  const list = sessionsOf(s).map((x) => ({ workshop: x.workshop, when: dayAndTime({ day: withYear(x.day), time: x.time === TIME_TBC ? x.time : x.time.toLowerCase() }) }));
  return new Set(list.map((x) => x.when)).size === 1 ? [list[0].when] : list.map((x) => `${x.workshop}: ${x.when}`);
}

/** Why these seats cannot be booked, or "" when they can. */
export async function seatsProblem(sessions: Session[], people: number) {
  // No payment for a workshop that is not open yet.
  const closed = sessions.find((x) => !bookableTitles().includes(x.workshop));
  if (closed) return `${closed.workshop}: ${NOT_OPEN.toLowerCase()}. Please choose another workshop.`;
  const over = sessions.find((x) => dayOver(x.day));
  if (over) return `${over.workshop}: ${over.day} is over. Please choose another day or workshop.`;
  const paid = (await listSeats()).filter((s) => s.status === "paid");
  for (const x of sessions) {
    // A workshop with one time of its own is counted by the day, so its seats stay right if its time changes.
    const own = publicWorkshops.all.some((w) => w.title === x.workshop && w.day && !w.times);
    const left = publicWorkshops.batchMax - paid.filter((s) => sessionsOf(s).some((y) => y.workshop === x.workshop && y.day === x.day && (own || y.time === x.time))).reduce((n, s) => n + s.people, 0);
    const when = own ? x.day : `${x.day}, ${x.time.toLowerCase()}`;
    if (left < people) return left > 0 ? `Only ${left} seats are left for ${x.workshop} on ${when}.` : `${x.workshop} is full on ${when}. Please choose another${own ? " workshop" : " time"}.`;
  }
  return "";
}

export type SeatStatus =
  | { state: "paid" | "refunded"; seat: SeatRecord }
  | { state: "pending"; seat: SeatRecord; startedAt?: string }
  | { state: "failed"; seat: SeatRecord; reason: string }
  | { state: "notfound" };

/** Asks Cashfree about a workshop order (the browser is never trusted) and saves it once it is paid. */
export async function seatStatus(orderId: string): Promise<SeatStatus & { attempted?: boolean }> {
  if (!isSeatOrder(orderId)) return { state: "notfound" };
  const seat = await getSeat(orderId);
  if (!seat) return { state: "notfound" };
  if (await orderRefunded(orderId)) return { state: "refunded", seat };
  const path = `/orders/${encodeURIComponent(orderId)}`;
  let order: CashfreeOrder;
  try {
    order = await cashfree<CashfreeOrder>(path, { method: "GET" });
  } catch (err) {
    if (err instanceof CashfreeError && err.status === 404) return { state: "notfound" };
    throw err;
  }
  const payments = order.order_status === "PAID" || order.order_status === "ACTIVE" ? await cashfree<CashfreePayment[]>(`${path}/payments`, { method: "GET" }) : [];
  const pay = payments.find((p) => p.payment_status === "SUCCESS");
  if (pay) {
    if (Math.round(order.order_amount) !== seat.total || Math.round(pay.payment_amount) !== seat.total) {
      await reportError({ source: "payments", path: "/booking", message: "A workshop payment does not match its price", extra: { order: orderId, amount: order.order_amount, expected: seat.total } });
      return { state: "failed", seat, reason: "The amount paid does not match the price. Our team will contact you." };
    }
    if (seat.status === "paid") return { state: "paid", seat };
    const time = pay.payment_completion_time ?? pay.payment_time;
    const paid: SeatRecord = {
      ...seat,
      status: "paid",
      paidIso: new Date(time ?? Date.now()).toISOString(),
      paidAt: istTime(time),
      method: METHODS[pay.payment_group ?? ""] ?? pay.payment_group ?? "Online",
      paymentId: String(pay.cf_payment_id),
      bankRef: pay.bank_reference || undefined,
    };
    await saveSeat(paid);
    return { state: "paid", seat: paid };
  }
  return { ...unpaidState(order, payments), seat, attempted: payments.length > 0 };
}

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** What was booked and paid, line by line: the booking page and both emails show the same. */
export function seatRows(s: SeatRecord): [string, string][] {
  return [
    ["Booking number", s.ref],
    ["Workshops", s.workshops.join(", ")],
    ["Day and time", seatWhen(s).join("; ")],
    ["People", String(s.people)],
    ["Name", s.name],
    ["Price", rupees(s.price)],
    ["GST (18%)", rupees(s.gst)],
    ["Total paid", rupees(s.total)],
    ["Paid on", s.paidAt ?? ""],
    ["Payment method", s.method ?? ""],
    ["Payment ID", s.paymentId ?? ""],
    ["Order ID", s.orderId],
  ];
}
export const seatNext = "Our team will send you the exact time and place before your workshop.";

/** The PDF receipt, on the same page design as the race receipts. */
export function seatReceipt(s: SeatRecord) {
  const each = seatPrice(s.workshops.length, 1).price;
  const b: PaidBooking = {
    ref: s.ref,
    orderId: s.orderId,
    paymentId: s.paymentId ?? "",
    method: s.method ?? "",
    paidAt: s.paidAt ?? "",
    paidIso: s.paidIso ?? "",
    bankRef: s.bankRef ?? "",
    pkg: { id: "workshops", chapter: "official", group: "Workshops", name: s.workshops.length > 1 ? `${s.workshops.length} workshops` : s.workshops[0], detail: s.price === each * s.people ? `${people(s.people)}, Rs. ${each} each` : people(s.people), price: s.price, address: false, tshirt: false },
    gst: s.gst,
    total: s.total,
    runner: s.name,
    guardian: "",
    email: s.email,
    phone: s.phone,
    details: [
      ["Workshops", s.workshops.join(", ")],
      ["Day and time", seatWhen(s).join("; ")],
    ],
    raw: {},
    event: ["Stallion Marathon, Workshops", ...(seatWhen(s).length === 1 ? seatWhen(s) : ["Days and times are listed below"]), "Hyderabad"],
  };
  return receiptPdf(b);
}

/** The visitor's confirmation and the team's alert, both with the receipt. */
export async function sendSeatEmails(s: SeatRecord) {
  const attachments = [{ filename: `Stallion-Marathon-receipt-${s.ref}.pdf`, content: Buffer.from(await seatReceipt(s)), contentType: "application/pdf" }];
  const list = seatRows(s);
  const plain = list.map(([k, v]) => `${k}: ${v}`);
  const table = (l: [string, string][]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e4dcf5">${rows(l)}</table>`;
  const link = `${site.url}/booking?order=${encodeURIComponent(s.orderId)}`;
  const first = s.name.split(" ")[0];
  const team: [string, string][] = [...list, ["Phone", s.phone], ["Email", s.email]];
  return [
    await sendMail({
      to: s.email,
      subject: `Workshop booking confirmed: ${s.ref}`,
      text: [`Hi ${first}, your workshop seats are booked and we have received ${rupees(s.total)}.`, seatNext, "", ...plain, "", `Your booking: ${link}`].join("\n"),
      html: shell(
        `Workshop booking ${s.ref} confirmed, ${rupees(s.total)} paid.`,
        `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">Your seats are booked, ${esc(first)}.</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5;color:#3d3366">We have received <strong>${rupees(s.total)}</strong>. ${esc(seatNext)} Your receipt is attached.</p>${table(list)}
<p style="margin:24px 0 0"><a href="${link}" style="display:inline-block;background:#3b1f8e;color:#f8f3fe;padding:12px 18px;text-decoration:none;font-weight:bold">View your booking</a></p>`,
      ),
      attachments,
    }),
    await sendMail({
      to: teamAddress(),
      subject: `PAID workshop booking ${s.ref}: ${people(s.people)}, ${rupees(s.total)}`,
      text: ["A paid workshop booking came in on the website.", "Please send them the exact time and place.", "", ...team.map(([k, v]) => `${k}: ${v}`)].join("\n"),
      html: shell(`Paid workshop booking ${s.ref}`, `<h1 style="margin:0 0 12px;font-size:24px;color:#1e1146">Paid workshop booking</h1><p style="margin:0 0 16px;font-size:16px;color:#3d3366">Please send them the exact time and place.</p>${table(team)}`),
      replyTo: s.email,
      attachments,
    }),
  ];
}

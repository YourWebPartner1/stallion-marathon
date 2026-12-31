import { runnerEmail, teamEmail, type PaidBooking } from "@/lib/booking-email";
import { cashfree, CashfreeError, type CashfreeOrder, type CashfreePayment } from "@/lib/cashfree";
import { sendMail, teamAddress } from "@/lib/mail";
import { priceOf, type Pkg } from "@/lib/packages";
import { reportError } from "@/lib/monitor";
import { receiptPdf } from "@/lib/receipt";
import { groupPrice, type GroupRunner } from "@/lib/group";
import { bibRangeFor, trackerPackage } from "@/lib/bibs";
import { ADD_ON_PRICE, needs, pickableWorkshops } from "@/lib/package-logic";
import { checkinUrl } from "@/lib/checkin";
import { assignBib, loadGroup, markCouponUsed, saveBooking, type BookingRecord, getBooking, orderRefunded } from "@/lib/store";

export const METHODS: Record<string, string> = {
  upi: "UPI",
  credit_card: "Credit card",
  debit_card: "Debit card",
  prepaid_card: "Prepaid card",
  net_banking: "Net banking",
  wallet: "Wallet",
  pay_later: "Pay later",
  cardless_emi: "Cardless EMI",
  credit_card_emi: "Credit card EMI",
  debit_card_emi: "Debit card EMI",
};

/** Shows a Cashfree time in India time, e.g. "28 Nov 2026, 3:42 pm IST". */
export function istTime(iso?: string) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return iso ?? "";
  return `${d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true })} IST`;
}

/** Order numbers we create look like SM-ABC123-1a2b3c; anything else is refused before calling Cashfree. */
export const validOrderId = (id: string) => /^SM-[A-Za-z0-9-]{4,40}$/.test(id);

/**
 * Asks Cashfree for an order and its payments. It counts as paid when the
 * order says PAID, or when a payment for the full amount says SUCCESS:
 * Cashfree can take a few seconds (UPI: up to half a minute) to move the
 * order to PAID after the payment itself succeeds.
 */
export async function checkOrder(orderId: string) {
  const id = encodeURIComponent(orderId);
  const order = await cashfree<CashfreeOrder>(`/orders/${id}`, { method: "GET" });
  const price = priceOf(order.order_tags?.pkg ?? "");
  let payments: CashfreePayment[] = [];
  if (order.order_status === "PAID" || order.order_status === "ACTIVE") {
    payments = await cashfree<CashfreePayment[]>(`/orders/${id}/payments`, { method: "GET" }).catch(() => []);
  }
  // A group or a coupon: the runners (and discount) were saved before payment; the expected amount is worked out again from them.
  const snap = Boolean(order.order_tags?.group || order.order_tags?.snap);
  const group = snap ? await groupOf(orderId) : null;
  const expected = snap ? (group?.total ?? NaN) : (price?.total ?? NaN);
  const pay = payments.find((p) => p.payment_status === "SUCCESS");
  const amountOk = Boolean(price) && Math.round(order.order_amount) === expected && (!pay || Math.round(pay.payment_amount) === expected);
  const paid = amountOk && (order.order_status === "PAID" || Boolean(pay));
  return { order, price, payments, pay, paid, amountOk, group, expected };
}

/** A group's runners with each one's package and price. Null when the order is not a group, or its runners are missing. */
async function groupOf(orderId: string) {
  const stored = await loadGroup(orderId);
  if (!stored?.runners.length) return null;
  const prices = groupPrice(
    stored.runners.map((r) => r.pkgId),
    stored.coupon,
    stored.runners.map((r) => r.addOn),
    stored.runners.map((r) => r.price),
  );
  if (!prices) return null;
  const runners: GroupRunner[] = stored.runners.map((r, i) => ({
    pkg: prices.lines[i].pkg,
    name: r.name,
    guardian: r.guardian,
    born: r.born,
    tshirt: r.tshirt,
    address: r.address,
    price: prices.lines[i].price,
    discount: prices.lines[i].discount,
    gst: prices.lines[i].gst,
    total: prices.lines[i].total,
    distance: r.distance,
    shorts: r.shorts,
    pickup: r.pickup,
    health: r.health,
    workshops: r.workshops,
    attend: r.attend,
    addOn: prices.lines[i].addOn || undefined,
  }));
  const coupon = stored.coupon && prices.discount > 0 ? { code: stored.coupon.code, label: stored.coupon.label, amount: prices.discount } : undefined;
  return {
    runners,
    price: prices.price,
    gst: prices.gst,
    total: prices.total,
    coupon,
    addOns: prices.addOns,
    gstin: stored.gstin,
    // Quick booking: what the runner sent later on /check-in, and whether that is still to come.
    detailsDue: Boolean(stored.detailsDue && !stored.detailsAt),
    detailsAt: stored.detailsAt,
    waiverAt: stored.waiverAt,
    referredBy: stored.referredBy,
    utm: stored.utm,
    school: stored.school,
    later: { city: stored.city, emergency: stored.emergency, extra: stored.extra },
  };
}

type Group = NonNullable<Awaited<ReturnType<typeof groupOf>>>;

function toBooking(order: CashfreeOrder, price: NonNullable<ReturnType<typeof priceOf>>, pay: CashfreePayment, group: Group | null): PaidBooking {
  const raw = order.order_tags ?? {};
  const first = group?.runners[0];
  // For a group, the first runner's own details come from the saved group.
  const later: { city?: string; emergency?: string; extra?: string } = group?.later ?? {};
  const tags: Record<string, string | undefined> = first
    ? {
        ...raw,
        born: first.born,
        tshirt: first.tshirt,
        address: first.address,
        guardian: first.guardian ?? raw.guardian,
        // Details sent later on /check-in take the place of the (empty) ones from booking.
        city: later.city ?? raw.city,
        emergency: later.emergency ?? raw.emergency,
        extra: [raw.extra, later.extra].filter(Boolean).join(", ") || undefined,
      }
    : raw;
  const c = order.customer_details ?? {};
  const details: [string, string][] = (
    [
      ["Date of birth and gender", tags.born],
      ["City", tags.city],
      ["T-shirt", tags.tshirt],
      ["Delivery address", tags.address],
      ["Emergency contact", tags.emergency],
      ["Organisation and notes", tags.extra],
    ] as [string, string | undefined][]
  ).filter((r): r is [string, string] => Boolean(r[1]));

  return {
    ref: tags.ref ?? order.order_id,
    orderId: order.order_id,
    paymentId: String(pay.cf_payment_id),
    method: METHODS[pay.payment_group ?? ""] ?? pay.payment_group ?? "Online",
    paidAt: istTime(pay.payment_completion_time ?? pay.payment_time),
    paidIso: new Date(pay.payment_completion_time ?? pay.payment_time ?? Date.now()).toISOString(),
    bankRef: pay.bank_reference ?? "",
    // The package as priced when the order was made.
    pkg: first?.pkg ?? price.pkg,
    gst: group?.gst ?? price.gst,
    total: group?.total ?? price.total,
    // Listed runner by runner only for a group; a single booking with a coupon keeps the simple layout.
    runners: group && group.runners.length > 1 ? group.runners : undefined,
    coupon: group?.coupon,
    extras: first ? { distance: first.distance, shorts: first.shorts, pickup: first.pickup, health: first.health, workshops: first.workshops, addOn: first.addOn, attend: first.attend } : undefined,
    addOns: group?.addOns || undefined,
    gstin: group?.gstin,
    runner: tags.runner || c.customer_name || "",
    guardian: tags.guardian ?? "",
    email: c.customer_email ?? "",
    phone: c.customer_phone ?? "",
    details,
    raw: { born: tags.born, city: tags.city, tshirt: tags.tshirt, address: tags.address, emergency: tags.emergency, extra: tags.extra },
    detailsDue: group?.detailsDue || undefined,
    detailsAt: group?.detailsAt,
    waiverAt: group?.waiverAt,
    referredBy: group?.referredBy,
    utm: group?.utm,
    school: group?.school,
    checkinUrl: group?.detailsDue ? checkinUrl(order.order_id) : undefined,
  };
}

/**
 * Reads an order and its payments from Cashfree (never trusting what the
 * webhook or browser says), checks it is paid for the right amount, and
 * returns the booking ready for emails. Null when it is not a valid paid booking.
 */
export async function loadPaidBooking(orderId: string): Promise<PaidBooking | null> {
  const { order, price, pay, paid, group } = await checkOrder(orderId);
  if (!paid || !price || !pay) return null;
  return toBooking(order, price, pay, group);
}

/** What the booking status page shows for an order. */
export type BookingStatus =
  | { state: "paid"; booking: PaidBooking }
  | { state: "pending"; orderId: string; ref: string; pkg: Pkg | null; total: number; runners?: number; startedAt?: string }
  | { state: "failed"; orderId: string; ref: string; pkg: Pkg | null; total: number; runners?: number; reason: string; expired: boolean }
  | { state: "notfound" };

/**
 * The state of an order, for the booking status page:
 * paid; pending (a payment is still being processed); failed (no successful
 * payment: failed, abandoned, never attempted, or the order expired); or not found.
 */
export async function bookingStatus(orderId: string): Promise<BookingStatus> {
  if (!validOrderId(orderId)) return { state: "notfound" };
  let r: Awaited<ReturnType<typeof checkOrder>>;
  try {
    r = await checkOrder(orderId);
  } catch (err) {
    if (err instanceof CashfreeError && err.status === 404) return { state: "notfound" };
    throw err;
  }
  const { order, price, payments, pay, paid, group, expected } = r;
  if (paid && price && pay) return { state: "paid", booking: toBooking(order, price, pay, group) };

  const base = {
    orderId: order.order_id,
    ref: order.order_tags?.ref ?? order.order_id,
    pkg: price?.pkg ?? null,
    total: Number.isFinite(expected) ? expected : Math.round(order.order_amount),
    runners: group?.runners.length,
  };
  return { ...base, ...unpaidState(order, payments, paid) };
}

/** An order without a confirmed payment: still being processed, or not completed and why. */
export function unpaidState(order: CashfreeOrder, payments: CashfreePayment[], paid = false): { state: "pending"; startedAt?: string } | { state: "failed"; reason: string; expired: boolean } {
  const latest = [...payments].sort((a, b) => String(b.payment_time ?? "").localeCompare(String(a.payment_time ?? "")))[0];
  // PENDING, or NOT_ATTEMPTED while a UPI request waits in the runner's app (Cashfree uses that word for both),
  // counts as still processing for 15 minutes after the attempt started.
  const recent = latest?.payment_time ? Date.now() - new Date(latest.payment_time).getTime() < 15 * 60_000 : false;
  if (order.order_status === "ACTIVE" && (latest?.payment_status === "PENDING" || (latest?.payment_status === "NOT_ATTEMPTED" && recent)))
    return { state: "pending", startedAt: latest?.payment_time ? new Date(latest.payment_time).toISOString() : undefined };
  if (order.order_status === "PAID" && !paid) return { state: "failed", reason: "The amount paid does not match the package. Our team will contact you.", expired: false };

  const expired = order.order_status === "EXPIRED" || order.order_status === "TERMINATED" || order.order_status === "TERMINATION_REQUESTED";
  const cancelled = order.order_status === "TERMINATED" || order.order_status === "TERMINATION_REQUESTED";
  let reason = cancelled
    ? "You cancelled this payment to pay again."
    : expired
      ? "This payment session expired before it was completed."
      : "The payment was not completed.";
  if (cancelled) {
    // Keep the cancel message, whatever the bank says about the old attempt.
  } else if (latest?.payment_status === "FAILED") reason = latest.payment_message && !/simulated/i.test(latest.payment_message) ? `The payment failed: ${latest.payment_message.replace(/[.\s]+$/, "")}.` : "The payment failed at the bank or payment app.";
  else if (latest?.payment_status === "USER_DROPPED") reason = "The payment was cancelled before it was completed.";
  return { state: "failed", reason, expired };
}

/** A paid booking as a row for the admin list. */
export function toRecord(b: PaidBooking, at = b.paidIso): BookingRecord {
  return {
    orderId: b.orderId,
    ref: b.ref,
    status: "paid",
    at,
    chapter: b.pkg.chapter,
    pkgId: b.pkg.id,
    pkgName: b.pkg.name,
    price: b.pkg.price,
    gst: b.gst,
    total: b.total,
    runner: b.runner,
    guardian: b.guardian || undefined,
    email: b.email,
    phone: b.phone,
    ...b.raw,
    method: b.method,
    paymentId: b.paymentId,
    bankRef: b.bankRef || undefined,
    coupon: b.coupon?.code,
    discount: b.coupon?.amount,
    distance: b.extras?.distance,
    shorts: b.extras?.shorts,
    pickup: b.extras?.pickup,
    health: b.extras?.health,
    workshops: workshopList(b.pkg, b.extras?.workshops),
    addOn: b.extras?.addOn ? Math.round(b.extras.addOn / ADD_ON_PRICE) : undefined,
    attend: b.extras?.attend,
    gstin: b.gstin,
    detailsDue: b.detailsDue || undefined,
    detailsAt: b.detailsAt,
    waiverAt: b.waiverAt,
    referredBy: b.referredBy,
    utm: b.utm,
    school: b.school,
  };
}

/** Saves a paid booking for the admin list (one row per runner for a group). Never stops a confirmation: a failure is reported, not thrown. */
export async function recordPaid(b: PaidBooking, paidAtIso?: string) {
  try {
    // A refunded order is finished: no new bib, no saving it back as paid.
    if (await orderRefunded(b.orderId)) return;
    // Count the coupon once per paid order (saving again is harmless).
    if (b.coupon) await markCouponUsed(b.coupon.code, b.orderId);
    if (!b.runners?.length) {
      b.bib = (await bibFor(b.orderId, b.pkg)) ?? undefined;
      await saveBooking({ ...toRecord(b, paidAtIso), workshops: await keptWorkshops(b.orderId, b.pkg, b.extras?.workshops), bib: b.bib });
      return;
    }
    const base = toRecord(b, paidAtIso);
    const label = `Group of ${b.runners.length}, booked by ${b.guardian || b.runner}`;
    for (const [i, r] of b.runners.entries()) {
      r.bib = (await bibFor(`${b.orderId}#${i + 1}`, r.pkg)) ?? undefined;
      await saveBooking({
        ...base,
        bib: r.bib,
        orderId: `${b.orderId}#${i + 1}`,
        order: b.orderId,
        group: label,
        chapter: r.pkg.chapter,
        pkgId: r.pkg.id,
        pkgName: r.pkg.name,
        price: r.price,
        discount: r.discount || undefined,
        coupon: r.discount ? b.coupon?.code : undefined,
        gst: r.gst,
        total: r.total,
        runner: r.name,
        guardian: r.guardian,
        born: r.born,
        tshirt: r.tshirt,
        address: r.address,
        distance: r.distance,
        shorts: r.shorts,
        pickup: r.pickup,
        health: r.health,
        workshops: await keptWorkshops(`${b.orderId}#${i + 1}`, r.pkg, r.workshops),
        addOn: r.addOn ? Math.round(r.addOn / ADD_ON_PRICE) : undefined,
        attend: r.attend,
      });
    }
  } catch (err) {
    await reportError({ source: "bookings", message: `Could not save a paid booking to the admin list: ${err instanceof Error ? err.message : err}`, extra: { order: b.orderId } });
  }
}

/** A runner's workshops for the records: their picks, or every workshop for Mustang and Black Stallion VIP. */
function workshopList(pkg: Pkg, picks?: string[]) {
  if (needs(pkg).picks === "all") return [...pickableWorkshops];
  return picks?.length ? picks : undefined;
}

/**
 * The same, but a booking saved before with every workshop keeps the list it has: saving it again (its page
 * opened, details sent, a repeated payment notice) must not change what was booked when the list on the site changes.
 */
async function keptWorkshops(rowId: string, pkg: Pkg, picks?: string[]) {
  return (needs(pkg).picks === "all" && (await getBooking(rowId))?.workshops) || workshopList(pkg, picks);
}

/** A Race Day runner's bib (the same number every time for the same runner); none for the Virtual Run. */
async function bibFor(rowId: string, pkg: Pkg) {
  const range = bibRangeFor(pkg);
  if (!range) return null;
  const bib = await assignBib(rowId, trackerPackage(pkg), range);
  if (bib === null) await reportError({ source: "bookings", message: `No bib numbers left for ${trackerPackage(pkg)} (range ${range.start}-${range.end}). Widen the range in lib/bibs.ts.`, extra: { order: rowId } });
  return bib;
}

/** Sends the runner's confirmation (with the PDF receipt) and the team alert for a paid order. */
export async function sendBookingEmails(b: PaidBooking) {
  const pdf = Buffer.from(await receiptPdf(b));
  const attachment = { filename: `Stallion-Marathon-receipt-${b.ref}.pdf`, content: pdf, contentType: "application/pdf" };
  const results = [];
  if (b.email) results.push(await sendMail({ ...runnerEmail(b), attachments: [attachment] }));
  results.push(await sendMail({ ...teamEmail(b, teamAddress()), attachments: [attachment] }));
  return results;
}

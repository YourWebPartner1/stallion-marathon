import { createHmac, timingSafeEqual } from "node:crypto";
import { reportError } from "@/lib/monitor";
import { CashfreeError, cashfreeSecret } from "@/lib/cashfree";
import { loadPaidBooking, recordPaid, sendBookingEmails } from "@/lib/confirm-booking";
import { syncRefund } from "@/lib/refund";
import { isSeatOrder, seatStatus, sendSeatEmails } from "@/lib/seats";
import { claimEmail, releaseEmail } from "@/lib/store";

/**
 * Cashfree calls this after every payment attempt (the order's notify_url),
 * even when the runner closes the page. A paid booking is confirmed here, on
 * the server: the signature proves the call is from Cashfree, the order is
 * re-read from Cashfree, and the confirmation and team emails go out.
 *
 * Cashfree retries anything but a 200, so a failure to send email returns 500
 * and Cashfree tries again later (at 2, 10 and 30 minutes).
 */
export async function POST(request: Request) {
  const secret = cashfreeSecret();
  if (!secret) return Response.json({ error: "Not configured." }, { status: 503 });

  // Cashfree's notices are a few kilobytes; refuse anything far larger before reading it.
  if (Number(request.headers.get("content-length") ?? 0) > 64_000) return Response.json({ error: "Too large." }, { status: 413 });
  // The signature covers the exact bytes sent, so read the raw body before parsing.
  const raw = await request.text();
  const timestamp = request.headers.get("x-webhook-timestamp") ?? "";
  const signature = request.headers.get("x-webhook-signature") ?? "";
  const expected = createHmac("sha256", secret).update(timestamp + raw).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (!timestamp || a.length !== b.length || !timingSafeEqual(a, b)) {
    console.warn("[webhook] bad signature");
    return Response.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: { type?: string; data?: { order?: { order_id?: string }; refund?: { order_id?: string }; payment?: { payment_status?: string; payment_message?: string } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid body." }, { status: 400 });
  }
  const orderId = event.data?.order?.order_id ?? event.data?.refund?.order_id ?? "";
  const attempt = request.headers.get("x-webhook-attempt") ?? "1";
  console.log(`[webhook] ${event.type} ${orderId} attempt ${attempt}`);

  // A refund made in the Cashfree dashboard: re-read Cashfree and mark the booking refunded.
  if (event.type === "REFUND_STATUS_WEBHOOK") {
    try {
      const result = orderId ? await syncRefund(orderId) : "no-booking";
      console.log(`[webhook] refund ${orderId}: ${result}`);
      return Response.json({ ok: true, refund: result });
    } catch (err) {
      await reportError({ source: "webhook", path: "/api/payments/webhook", message: `Refund not recorded yet (Cashfree will retry): ${err instanceof Error ? err.message : err}`, extra: { order: orderId } });
      return Response.json({ error: "Try again." }, { status: 500 });
    }
  }

  if (event.type !== "PAYMENT_SUCCESS_WEBHOOK") {
    // Failed or abandoned payments: nothing to confirm; the runner can try again on the page.
    if (event.type === "PAYMENT_FAILED_WEBHOOK" || event.type === "PAYMENT_USER_DROPPED_WEBHOOK") {
      console.log(`[webhook] ${orderId} not paid: ${event.data?.payment?.payment_message ?? event.data?.payment?.payment_status ?? ""}`);
    }
    return Response.json({ ok: true });
  }

  // Workshop seats (Maya, 30 December 2026): their own record and emails, same checks.
  if (isSeatOrder(orderId)) {
    try {
      const s = await seatStatus(orderId);
      if (s.state === "pending" || s.state === "failed") throw new Error(`Cashfree does not show it as paid yet (${s.state})`);
      if (s.state !== "paid") {
        // A finished refund needs nothing more; a payment with no saved booking needs a person to look.
        if (s.state === "notfound") await reportError({ source: "webhook", path: "/api/payments/webhook", message: "Cashfree reported a workshop payment, but no such booking is saved (check it in the Cashfree dashboard)", extra: { order: orderId } });
        return Response.json({ ok: true, confirmed: false });
      }
      if (!(await claimEmail(orderId).catch(() => true))) return Response.json({ ok: true, confirmed: true, ref: s.seat.ref, emailed: "before" });
      try {
        await sendSeatEmails(s.seat);
      } catch (err) {
        await releaseEmail(orderId).catch(() => {});
        throw err;
      }
      return Response.json({ ok: true, confirmed: true, ref: s.seat.ref });
    } catch (err) {
      await reportError({ source: "webhook", path: "/api/payments/webhook", message: `Paid workshop booking not confirmed yet (Cashfree will retry): ${err instanceof Error ? err.message : err}`, extra: { order: orderId } });
      return Response.json({ error: "Try again." }, { status: 500 });
    }
  }

  try {
    const booking = await loadPaidBooking(orderId);
    if (!booking) {
      await reportError({ source: "webhook", path: "/api/payments/webhook", message: "Cashfree reported a payment, but the order is not a valid paid booking (check it in the Cashfree dashboard)", extra: { order: orderId } });
      return Response.json({ ok: true, confirmed: false });
    }
    await recordPaid(booking);
    // Emails go out once per order, even if Cashfree sends the same notice again.
    // If the store cannot be reached, send anyway: a rare double email beats none.
    const first = await claimEmail(orderId).catch(() => true);
    if (!first) {
      console.log(`[webhook] ${orderId} already confirmed and emailed; nothing more to do`);
      return Response.json({ ok: true, confirmed: true, ref: booking.ref, emailed: "before" });
    }
    try {
      const sent = await sendBookingEmails(booking);
      console.log(`[webhook] ${orderId} confirmed ${booking.ref}; emails ${sent.map((s) => (s.sent ? "sent" : "saved")).join(", ")}`);
    } catch (err) {
      await releaseEmail(orderId).catch(() => {});
      throw err;
    }
    return Response.json({ ok: true, confirmed: true, ref: booking.ref });
  } catch (err) {
    // An order Cashfree does not know will never confirm, so do not ask for retries.
    if (err instanceof CashfreeError && err.status === 404) {
      console.error(`[webhook] ${orderId}: ${err.message}`);
      return Response.json({ ok: true, confirmed: false });
    }
    await reportError({ source: "webhook", path: "/api/payments/webhook", message: `Paid booking not confirmed yet (Cashfree will retry): ${err instanceof Error ? err.message : err}`, extra: { order: orderId } });
    return Response.json({ error: "Try again." }, { status: 500 });
  }
}

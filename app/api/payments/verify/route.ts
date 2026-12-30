import { CashfreeError, cashfreeKeys } from "@/lib/cashfree";
import { reportError } from "@/lib/monitor";
import { checkOrder } from "@/lib/confirm-booking";
import { isSeatOrder, seatStatus } from "@/lib/seats";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

/**
 * Tells the booking page whether an order is paid, by asking Cashfree (the
 * browser's word is never taken for it). A plain answer, paid or not, is a
 * 200 with ok true or false; errors are kept for bad requests and outages.
 */
export async function POST(request: Request) {
  if (!cashfreeKeys()) return Response.json({ error: "Online payment is not set up yet." }, { status: 503 });
  // The page checks every 5 seconds while paying; 60 a minute per visitor leaves plenty of room.
  if (!allow(`verify:${clientIp(request)}`, 60, 60_000)) return tooMany(60);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const orderId = String(body.orderId ?? "");
  if (!/^SM-[A-Za-z0-9-]{4,40}$/.test(orderId)) return Response.json({ error: "Missing payment details." }, { status: 400 });

  try {
    if (isSeatOrder(orderId)) {
      const s = await seatStatus(orderId);
      return Response.json({ ok: s.state === "paid", attempted: Boolean(s.attempted) });
    }
    const { order, price, paid, amountOk, payments, group } = await checkOrder(orderId);
    // Whether the runner tried to pay at all: any attempt ends on the booking page, which explains the outcome.
    const attempted = payments.length > 0;
    const tags = order.order_tags ?? {};
    if (!amountOk || !price) {
      await reportError({ source: "payments", path: "/api/payments/verify", message: "Paid amount does not match the package", extra: { order: orderId, amount: order.order_amount, package: tags.pkg } });
      return Response.json({ ok: false, error: "The payment amount does not match the package." });
    }
    if (!paid) return Response.json({ ok: false, attempted, status: order.order_status, error: "The payment is not complete." });
    return Response.json({ ok: true, orderId, ref: tags.ref ?? orderId, pkgName: group ? `Group of ${group.runners.length}` : price.pkg.name, total: group?.total ?? price.total, name: tags.runner || order.customer_details?.customer_name || "" });
  } catch (err) {
    if (err instanceof CashfreeError && err.status === 404) return Response.json({ ok: false, error: "No such payment was found." });
    await reportError({ source: "payments", path: "/api/payments/verify", message: `Could not check a payment with Cashfree: ${err instanceof Error ? err.message : err}` });
    return Response.json({ error: "We could not reach the payment service to confirm." }, { status: 502 });
  }
}

import { cashfree, cashfreeKeys, type CashfreeOrder } from "@/lib/cashfree";
import { validOrderId } from "@/lib/confirm-booking";
import { site } from "@/lib/content";
import { reportError } from "@/lib/monitor";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * "Money not taken? Pay again" on the pending page: cancels the stuck order at
 * Cashfree first, so the old attempt can no longer go through and charge the
 * runner twice. Answers { cancelled: true } when the runner may pay again, or
 * { paid: true } when the old payment went through after all.
 */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return Response.json({ error: "Forbidden" }, { status: 403 });
  if (!allow(`cancel:${clientIp(request)}`, 10, 10 * 60_000)) return Response.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  if (!cashfreeKeys()) return Response.json({ error: "Online payment is not switched on." }, { status: 503 });

  const body = (await request.json().catch(() => ({}))) as { orderId?: unknown };
  const orderId = String(body.orderId ?? "");
  if (!validOrderId(orderId)) return Response.json({ error: "Unknown order." }, { status: 400 });

  try {
    const order = await cashfree<CashfreeOrder>(`/orders/${encodeURIComponent(orderId)}`, { method: "GET" });
    if (order.order_status === "PAID") return Response.json({ paid: true });
    if (order.order_status !== "ACTIVE") return Response.json({ cancelled: true });
    const after = await cashfree<CashfreeOrder>(`/orders/${encodeURIComponent(orderId)}`, { method: "PATCH", body: { order_status: "TERMINATED" } });
    if (after.order_status === "PAID") return Response.json({ paid: true });
    return Response.json({ cancelled: true });
  } catch (err) {
    await reportError({ source: "payments", path: "/api/payments/cancel", message: `Could not cancel a pending order: ${err instanceof Error ? err.message : err}`, extra: { order: orderId } });
    return Response.json({ error: "We could not cancel this payment just now. Please wait a few minutes, or contact us with your order number." }, { status: 502 });
  }
}

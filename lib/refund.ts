import { bibRangeFor, trackerPackage } from "@/lib/bibs";
import { cashfree, cashfreeKeys, type CashfreeOrder } from "@/lib/cashfree";
import { priceOf } from "@/lib/packages";
import { isSeatOrder } from "@/lib/seats";
import { dropBibClaim, getSeat, listBookings, markOrderRefunded, releaseBib, saveBooking, saveSeat } from "@/lib/store";

type CashfreeRefund = { refund_status?: string; refund_amount?: number };

/**
 * How much Cashfree has actually refunded for an order (successful refunds only),
 * and the order's amount. Refunds are made in the Cashfree dashboard; this only reads them.
 */
export async function refundedAtCashfree(orderId: string) {
  if (!cashfreeKeys()) return null;
  const path = `/orders/${encodeURIComponent(orderId)}`;
  const [order, refunds] = await Promise.all([
    cashfree<CashfreeOrder>(path, { method: "GET" }),
    cashfree<CashfreeRefund[]>(`${path}/refunds`, { method: "GET" }),
  ]);
  const amount = (Array.isArray(refunds) ? refunds : [])
    .filter((r) => r.refund_status === "SUCCESS")
    .reduce((s, r) => s + Number(r.refund_amount ?? 0), 0);
  return { amount: Math.round(amount * 100) / 100, orderAmount: Number(order.order_amount ?? 0) };
}

/**
 * Brings an order's admin rows in line with Cashfree's refunds.
 * Full refund: every runner becomes "Refunded" and their bibs are given back when
 * they were the last ones handed out. Partial refund: the amount is noted, the
 * booking stays paid. Returns what happened.
 */
export async function syncRefund(orderId: string): Promise<"full" | "partial" | "none" | "no-booking" | "no-keys"> {
  const order = orderId.split("#")[0];
  const at = await refundedAtCashfree(order);
  if (!at) return "no-keys";
  if (at.amount <= 0) return "none";
  if (isSeatOrder(order)) {
    const seat = await getSeat(order);
    if (!seat || seat.status === "started") return "no-booking";
    const all = at.amount >= at.orderAmount - 0.5;
    if (all) await markOrderRefunded(order);
    await saveSeat({ ...seat, status: all ? "refunded" : seat.status, refunded: at.amount });
    return all ? "full" : "partial";
  }
  const rows = (await listBookings()).filter((b) => b.orderId === order || b.order === order || b.orderId.startsWith(`${order}#`));
  if (!rows.length) return "no-booking";

  const now = new Date().toISOString();
  const full = at.amount >= at.orderAmount - 0.5;
  if (!full) {
    // Note the partial refund on the first runner's row; nothing else changes.
    const first = rows.find((r) => r.orderId === order || r.orderId === `${order}#1`) ?? rows[0];
    await saveBooking({ ...first, refunded: at.amount, refundedAt: now });
    return "partial";
  }

  await markOrderRefunded(order);
  const freed: { bib: number; pkgId: string }[] = [];
  for (const r of rows) {
    const bib = (await dropBibClaim(r.orderId)) ?? r.bib ?? null;
    if (bib) freed.push({ bib, pkgId: r.pkgId });
    await saveBooking({ ...r, status: "refunded", refunded: r.total, refundedAt: now, bib: undefined });
  }
  // Highest first, so a group's run of numbers can all be given back.
  for (const { bib, pkgId } of freed.sort((a, b) => b.bib - a.bib)) {
    const pkg = priceOf(pkgId)?.pkg;
    const range = pkg ? bibRangeFor(pkg) : null;
    if (pkg && range) await releaseBib(bib, trackerPackage(pkg), range.start);
  }
  return "full";
}

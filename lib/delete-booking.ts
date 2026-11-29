import { bibRangeFor, trackerPackage } from "@/lib/bibs";
import { priceOf } from "@/lib/packages";
import { listBookings, releaseBib, removeBookingRows } from "@/lib/store";

/**
 * Deletes one booking from the admin list: a single runner, or every runner of a
 * group (rows "order#1", "order#2" …). Bibs are given back when they were the
 * last ones handed out in their range. Cashfree is not touched: a real payment
 * stays in the Cashfree dashboard and is refunded there if needed.
 */
export async function deleteBooking(id: string) {
  const order = id.split("#")[0];
  const rows = (await listBookings()).filter((b) => b.orderId === order || b.order === order || b.orderId.startsWith(`${order}#`));
  if (!rows.length) return { removed: 0, ref: "" };

  const held = await removeBookingRows(
    order,
    rows.map((r) => r.orderId),
  );
  // Highest bib first, so a group's run of numbers can all be given back.
  const freed = rows
    .map((r) => ({ r, bib: held[r.orderId] }))
    .filter((x) => x.bib)
    .sort((a, b) => b.bib - a.bib);
  for (const { r, bib } of freed) {
    const pkg = priceOf(r.pkgId)?.pkg;
    const range = pkg ? bibRangeFor(pkg) : null;
    if (pkg && range) await releaseBib(bib, trackerPackage(pkg), range.start);
  }
  return { removed: rows.length, ref: rows[0].ref };
}

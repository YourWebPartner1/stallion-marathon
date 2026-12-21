import { bookingCountShowsFrom } from "@/lib/content";
import { allow, clientIp } from "@/lib/rate-limit";
import { getSettings, groupsAvailable, listBookings } from "@/lib/store";

/**
 * How many runners have booked and paid, for the "runners booked" line in the
 * hero (change brief, 30 November 2026: "a live booking count when numbers
 * grow"). Below the threshold it answers null and the line stays hidden.
 * Counted at most every 5 minutes per server.
 */
let cached: { at: number; count: number | null } | null = null;

export async function GET(request: Request) {
  if (!allow(`count:${clientIp(request)}`, 30, 60_000)) return Response.json({ count: null }, { status: 429 });
  if (!groupsAvailable()) return Response.json({ count: null });
  if (!cached || Date.now() - cached.at > 5 * 60_000) {
    try {
      const paid = (await listBookings()).filter((b) => b.status === "paid").length;
      const from = (await getSettings().catch(() => ({}) as { bookingCountShowsFrom?: number })).bookingCountShowsFrom ?? bookingCountShowsFrom;
      cached = { at: Date.now(), count: paid >= from ? paid : null };
    } catch {
      cached = { at: Date.now(), count: null };
    }
  }
  return Response.json({ count: cached.count }, { headers: { "Cache-Control": "public, max-age=60" } });
}

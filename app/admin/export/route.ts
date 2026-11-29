import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { applyFilter, readFilter, toCsv } from "@/lib/admin-bookings";
import { listBookings } from "@/lib/store";

/** Downloads the bookings (with the same filters as the admin page) as a CSV file for Excel. Team only. */
export async function GET(request: Request) {
  if (!isValidSession(sessionFromRequest(request))) return new Response("Please sign in at /admin first.", { status: 401 });
  const url = new URL(request.url);
  const filter = readFilter(Object.fromEntries(url.searchParams));
  const list = applyFilter(await listBookings(), filter);
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return new Response(toCsv(list), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="stallion-bookings-${day}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { masterSheet } from "@/lib/master-sheet";
import { reportError } from "@/lib/monitor";
import { listBookings } from "@/lib/store";

/** Downloads the master sheet (Maya's booking tracker, filled with every website booking). Team only. */
export async function GET(request: Request) {
  if (!isValidSession(sessionFromRequest(request))) return new Response("Please sign in at /admin first.", { status: 401 });
  try {
    const file = await masterSheet(await listBookings());
    const day = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    return new Response(Buffer.from(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Stallion-Booking-Tracker-${day}.xlsx"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (err) {
    await reportError({ source: "admin", path: "/admin/master", message: `Could not make the master sheet: ${err instanceof Error ? err.message : err}` });
    return new Response("The master sheet could not be made just now. Please try again.", { status: 500 });
  }
}

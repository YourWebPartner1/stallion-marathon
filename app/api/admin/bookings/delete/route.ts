import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { deleteBooking } from "@/lib/delete-booking";
import { reportError } from "@/lib/monitor";

/** The admin list's "Delete booking" form posts here. Team only; needs the confirm tick. */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?error=signin");

  const form = await request.formData().catch(() => null);
  const order = String(form?.get("order") ?? "").trim().slice(0, 80);
  if (!order) return back("?deleted=none");
  if (form?.get("confirm") !== "on") return back("?deleted=unconfirmed");

  try {
    const { removed, ref } = await deleteBooking(order);
    return back(removed ? `?deleted=${encodeURIComponent(ref || order)}` : "?deleted=none");
  } catch (err) {
    await reportError({ source: "admin", path: "/api/admin/bookings/delete", message: `Could not delete a booking: ${err instanceof Error ? err.message : err}`, extra: { order } });
    return back("?deleted=failed");
  }
}

const back = (q: string) => new Response(null, { status: 303, headers: { Location: `/admin${q}` } });

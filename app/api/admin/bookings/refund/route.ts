import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { reportError } from "@/lib/monitor";
import { syncRefund } from "@/lib/refund";

/**
 * The admin list's "Mark as refunded" form posts here. It never refunds money:
 * the team refunds in the Cashfree dashboard, then this checks Cashfree and
 * updates the booking (Refunded, or a partial refund noted). Team only.
 */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?error=signin");

  const form = await request.formData().catch(() => null);
  const order = String(form?.get("order") ?? "").trim().slice(0, 80);
  if (!order) return back("?refund=missing");
  if (form?.get("confirm") !== "on") return back("?refund=unconfirmed");

  try {
    const result = await syncRefund(order);
    return back(`?refund=${result}&order=${encodeURIComponent(order.split("#")[0])}`);
  } catch (err) {
    await reportError({ source: "admin", path: "/api/admin/bookings/refund", message: `Could not check a refund: ${err instanceof Error ? err.message : err}`, extra: { order } });
    return back("?refund=failed");
  }
}

const back = (q: string) => new Response(null, { status: 303, headers: { Location: `/admin${q}` } });

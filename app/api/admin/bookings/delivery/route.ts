import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { sendMail } from "@/lib/mail";
import { priceOf } from "@/lib/packages";
import { shippedEmail } from "@/lib/results";
import { listBookings, saveBooking, type Delivery } from "@/lib/store";

/**
 * The admin list's delivery form: a runner's kit is packed, shipped (with courier
 * and tracking, and the runner is emailed) or delivered. Team only.
 */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?error=signin");
  const f = await request.formData().catch(() => null);
  const row = String(f?.get("row") ?? "").slice(0, 120);
  const status = String(f?.get("status") ?? "");
  const b = row ? (await listBookings()).find((r) => r.orderId === row) : undefined;
  if (!b || b.status !== "paid" || !priceOf(b.pkgId)?.pkg.address) return back("?delivery=none");
  const ref = encodeURIComponent(b.ref);
  if (status === "") {
    await saveBooking({ ...b, delivery: undefined });
    return back(`?delivery=saved&order=${ref}`);
  }
  if (status !== "packed" && status !== "shipped" && status !== "delivered") return back("?delivery=none");
  const courier = String(f?.get("courier") ?? "").trim().slice(0, 60) || undefined;
  const tracking = String(f?.get("tracking") ?? "").trim().slice(0, 200) || undefined;
  const d: Delivery = { status, courier, tracking, at: b.delivery?.status === status ? b.delivery.at : new Date().toISOString() };
  await saveBooking({ ...b, delivery: d });
  // Email the runner once, when it first goes to "shipped".
  const tell = Boolean(b.email) && status === "shipped" && b.delivery?.status !== "shipped" && b.delivery?.status !== "delivered" && f?.get("notify") === "on";
  if (tell && b.email) await sendMail({ ...shippedEmail(b, d), to: b.email }).catch(() => null);
  return back(`?delivery=${tell ? "emailed" : "saved"}&order=${ref}`);
}

const back = (q: string) => new Response(null, { status: 303, headers: { Location: `/admin${q}` } });

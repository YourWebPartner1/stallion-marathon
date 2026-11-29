import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { normaliseCode, type Coupon } from "@/lib/coupons";
import { site } from "@/lib/content";
import { packages } from "@/lib/packages";
import { deleteCoupon, getCoupon, saveCoupon } from "@/lib/store";

/**
 * The Coupons page's forms post here: create (or replace) a coupon, switch it
 * on or off, or delete it. Team only; returns to /admin/coupons with a message.
 */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?msg=signin");

  const form = await request.formData().catch(() => null);
  if (!form) return back("?msg=error");
  const get = (k: string) => String(form.get(k) ?? "").trim();
  const action = get("action");
  const code = normaliseCode(get("code"));
  if (code.length < 3) return back("?msg=code");

  if (action === "delete") {
    await deleteCoupon(code);
    return back(`?msg=deleted&code=${code}`);
  }
  if (action === "toggle") {
    const c = await getCoupon(code);
    if (!c) return back("?msg=missing");
    await saveCoupon({ ...c, active: !c.active });
    return back(`?msg=${c.active ? "off" : "on"}&code=${code}`);
  }

  // Create or replace.
  const type = get("type") === "flat" ? "flat" : "percent";
  const value = Math.round(Number(get("value")));
  if (!Number.isFinite(value) || value < 1 || (type === "percent" && value > 90) || (type === "flat" && value > 50000)) return back("?msg=value");
  const scopeIn = get("scope");
  const scope: Coupon["scope"] = scopeIn === "virtual" || scopeIn === "official" || scopeIn === "packages" ? scopeIn : "all";
  const chosen = form.getAll("packages").map(String).filter((id) => packages.some((p) => p.id === id));
  if (scope === "packages" && !chosen.length) return back("?msg=packages");
  const date = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(get(k)) ? get(k) : undefined);
  const startsOn = date("startsOn");
  const endsOn = date("endsOn");
  if (startsOn && endsOn && endsOn < startsOn) return back("?msg=dates");
  const maxUses = Math.round(Number(get("maxUses")));
  const existing = await getCoupon(code);

  await saveCoupon({
    code,
    label: get("label").slice(0, 60) || code,
    type,
    value,
    scope,
    packages: scope === "packages" ? chosen : [],
    startsOn,
    endsOn,
    maxUses: Number.isFinite(maxUses) && maxUses > 0 ? maxUses : undefined,
    active: form.get("active") === "on",
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  });
  return back(`?msg=${existing ? "updated" : "created"}&code=${code}`);
}

function back(q: string) {
  return new Response(null, { status: 303, headers: { Location: `/admin/coupons${q}` } });
}

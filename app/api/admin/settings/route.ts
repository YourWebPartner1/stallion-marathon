import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { placeLimits, site } from "@/lib/content";
import { packages } from "@/lib/packages";
import { getSettings, saveSettings, type SiteSettings } from "@/lib/store";

const whole = (v: FormDataEntryValue | null, min: number, max: number) => {
  const s = String(v ?? "").replace(/[,\s₹]/g, "");
  if (s === "") return null;
  const n = Number(s);
  return Number.isInteger(n) && n >= min && n <= max ? n : NaN;
};

/** Saves /admin/settings. Place limits and the runner counter apply at once; prices and the banner on the next publish. */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const back = (q: string) => new Response(null, { status: 303, headers: { Location: `${here}/admin/settings${q}` } });
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?msg=signin");
  const f = await request.formData();
  const before = await getSettings();
  const next: SiteSettings = { ...before };
  const changes: string[] = [];

  const prices: Record<string, number> = {};
  for (const p of packages.filter((p) => !p.hidden)) {
    const n = whole(f.get(`price:${p.id}`), 1, 500000);
    if (Number.isNaN(n)) return back(`?msg=badprice&pkg=${encodeURIComponent(p.id)}`);
    const now = before.prices?.[p.id] ?? p.price;
    const set = n ?? p.price;
    prices[p.id] = set;
    if (set !== now) changes.push(`${p.group} ${p.name}: ₹${now} → ₹${set}`);
  }
  next.prices = prices;

  const places: Record<string, number | null> = {};
  for (const g of Object.keys(placeLimits)) {
    const n = whole(f.get(`places:${g}`), 0, 100000);
    if (Number.isNaN(n)) return back("?msg=badplaces");
    places[g] = n;
    const was = before.places?.[g] !== undefined ? before.places[g] : placeLimits[g];
    if (n !== was) changes.push(`${g} places: ${was ?? "no limit"} → ${n ?? "no limit"}`);
  }
  next.places = places;

  const below = whole(f.get("showPlacesLeftBelow"), 0, 10000);
  const count = whole(f.get("bookingCountShowsFrom"), 0, 1000000);
  if (Number.isNaN(below) || Number.isNaN(count)) return back("?msg=badnumber");
  if ((below ?? undefined) !== before.showPlacesLeftBelow) changes.push(`"Only N left" shows from: ${below ?? "default"}`);
  if ((count ?? undefined) !== before.bookingCountShowsFrom) changes.push(`Runner counter shows from: ${count ?? "default"}`);
  next.showPlacesLeftBelow = below ?? undefined;
  next.bookingCountShowsFrom = count ?? undefined;

  const banner = String(f.get("banner") ?? "").replace(/\s+/g, " ").trim().slice(0, 90);
  if (banner !== (before.banner ?? "")) changes.push(banner ? `Banner: "${banner}"` : "Banner: back to the automatic dates");
  next.banner = banner;

  if (!changes.length) return back("?msg=nochange");
  const at = new Date().toISOString();
  next.updatedAt = at;
  next.history = [{ at, what: changes.join("; ").slice(0, 600) }, ...(before.history ?? [])].slice(0, 20);
  await saveSettings(next);
  return back("?msg=saved");
}

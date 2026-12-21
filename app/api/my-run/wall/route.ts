import { site } from "@/lib/content";
import { priceOf } from "@/lib/packages";
import { bookingsFor } from "@/lib/results";
import { runnerFromRequest } from "@/lib/runner-auth";
import { setWall } from "@/lib/store";

/** Puts a runner's name on the Wall of Hoofprints, or takes it off (their choice, from My Run). Never children. */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  const email = runnerFromRequest(request);
  if (!email) return Response.redirect(new URL("/my-run", request.url), 303);
  const f = await request.formData();
  const row = String(f.get("row") ?? "");
  const b = (await bookingsFor(email)).find((x) => x.orderId === row);
  const pkg = b ? priceOf(b.pkgId)?.pkg : null;
  if (!b || !pkg || pkg.kid) return new Response(null, { status: 303, headers: { Location: `${here}/my-run` } });
  if (f.get("on") === "1") {
    // First name and the first letter of the surname only.
    const [first, ...rest] = b.runner.trim().split(/\s+/);
    const last = rest.length ? ` ${rest[rest.length - 1][0].toUpperCase()}.` : "";
    const city = (b.city ?? "").split(",")[0].trim().slice(0, 30) || undefined;
    await setWall({ rowId: row, email, name: `${first}${last}`.slice(0, 40), city, run: pkg.chapter === "virtual" ? `${pkg.name}, ${pkg.detail.replace(/ a day for two days \(50 km total\)/, " × 2 days")}` : `Race Day ${pkg.name}`, at: new Date().toISOString() }, row);
  } else await setWall(null, row);
  return new Response(null, { status: 303, headers: { Location: `${here}/my-run?wall=${f.get("on") === "1" ? "on" : "off"}#${encodeURIComponent(row)}` } });
}

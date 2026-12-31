import { schoolFromCookie } from "@/lib/schools-groups";
import { utmFromCookie } from "@/lib/analytics";
import { placesProblem } from "@/lib/inventory";
import { isMinor, parentConsentNote, validDob } from "@/lib/age";
import { site } from "@/lib/content";
import { reportError } from "@/lib/monitor";
import { checkCoupon } from "@/lib/coupon-check";
import { extraProblem, groupPrice, MAX_RUNNERS, type ExtraRunner } from "@/lib/group";
import { newPicksProblem, needs, pickableWorkshops, readRunnerExtras, relevantExtras } from "@/lib/package-logic";
import { priceOf } from "@/lib/packages";
import { allow, clientIp } from "@/lib/rate-limit";
import { getSchool, saveBooking } from "@/lib/store";

/**
 * A "book now, pay later" request: saved to the admin list as pay-later while
 * the runner's WhatsApp message goes to the team. The WhatsApp message stays
 * the real request; this is the team's record of it.
 */
export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  if (!allow(`request:${clientIp(request)}`, 10, 10 * 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return Response.json({ error: "Invalid request." }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (String(body.website ?? "").trim()) return Response.json({ error: "Invalid request." }, { status: 400 });
  const price = priceOf(String(body.pkg ?? ""));
  const t = (k: string, n = 255) => String(body[k] ?? "").trim().slice(0, n);
  const ref = t("ref", 20);
  if (!price || !/^SM-[A-Z0-9]{2,12}$/.test(ref) || t("name").length < 2) return Response.json({ error: "Invalid request." }, { status: 400 });

  const join = (...p: string[]) => p.filter(Boolean).join(", ");
  // Runners under 18 on race day must confirm a parent or guardian's permission.
  // Quick booking (6 December 2026): only name, phone and email; the team collects the rest.
  const quick = body.quick === true;
  if (!quick && !validDob(t("dob", 20))) return Response.json({ error: "Please enter a valid date of birth." }, { status: 400 });
  const minor = t("dob", 20) ? isMinor(t("dob", 20)) : false;
  if (t("consent", 5) !== "on") return Response.json({ error: "Please tick the box to accept the participant waiver, terms and refund policy." }, { status: 400 });
  if (minor && t("parentConsent", 5) !== "on") return Response.json({ error: "Please tick the parent or guardian permission box." }, { status: 400 });
  // Extra runners (group booking), checked the same way as for online payment.
  const extras: ExtraRunner[] = (Array.isArray(body.extras) ? (body.extras as Record<string, unknown>[]) : []).slice(0, MAX_RUNNERS - 1).map((x) => {
    const v = (k: string, n: number) => String(x?.[k] ?? "").trim().slice(0, n);
    return { pkg: v("pkg", 40), name: v("name", 100), dob: v("dob", 20), gender: v("gender", 30), tshirt: v("tshirt", 20), address: v("address", 400) };
  });
  if (extras.some((x) => extraProblem(x, price.pkg.chapter, t("address", 400)))) return Response.json({ error: "Invalid request." }, { status: 400 });
  const label = extras.length ? `Group of ${extras.length + 1}, booked by ${t("guardian", 100) || t("name", 100)}` : undefined;
  // A coupon the runner applied: checked again; if it is no longer valid the request is kept without it.
  const pkgIds = [price.pkg.id, ...extras.map((x) => x.pkg)];
  const full = await placesProblem(pkgIds).catch(() => null);
  if (full) return Response.json({ error: full }, { status: 409 });
  const checked = t("coupon", 40) ? await checkCoupon(t("coupon", 40), pkgIds) : null;
  const rule = checked && "rule" in checked ? checked.rule : null;
  // Tracker fields per runner (only the ones each package uses).
  const rawX = Array.isArray(body.extras) ? (body.extras as Record<string, unknown>[]) : [];
  const runnerPkgs = pkgIds.map((id) => priceOf(id)!.pkg);
  const runnerExtras = [readRunnerExtras(body), ...extras.map((_, i) => readRunnerExtras(rawX[i] ?? {}))].map((x, i) => relevantExtras(runnerPkgs[i], x));
  // Workshops not open for booking yet: the same rule as for online payment.
  for (const [i, p] of runnerPkgs.entries()) {
    const held = newPicksProblem(p, { ...runnerExtras[i], workshops: readRunnerExtras(i ? (rawX[i - 1] ?? {}) : body).workshops });
    if (held) return Response.json({ error: i ? `Runner ${i + 1}: ${held}` : held }, { status: 409 });
  }
  const lines = groupPrice(pkgIds, rule, runnerExtras.map((x) => x.addOn))!.lines;
  const fields = (i: number) => ({ ...runnerExtras[i], workshops: needs(runnerPkgs[i]).picks === "all" ? [...pickableWorkshops] : runnerExtras[i].workshops });
  const vip = needs(price.pkg).application;
  const schoolCode = schoolFromCookie(request.headers.get("cookie"));
  const school = schoolCode ? await getSchool(schoolCode).catch(() => null) : null;
  const organisation = t("organisation", 120) || school?.name || "";
  const money = (i: number) => ({ price: lines[i].price, gst: lines[i].gst, total: lines[i].total, discount: lines[i].discount || undefined, coupon: lines[i].discount ? rule?.code : undefined });
  try {
    await saveBooking({
      orderId: extras.length ? `${ref}#1` : ref,
      order: extras.length ? ref : undefined,
      group: label,
      ref,
      status: "pay-later",
      detailsDue: quick || undefined,
      at: new Date().toISOString(),
      waiverAt: new Date().toISOString(),
      utm: utmFromCookie(request.headers.get("cookie")),
      school: school?.code,
      chapter: price.pkg.chapter,
      pkgId: price.pkg.id,
      pkgName: price.pkg.name,
      ...money(0),
      ...fields(0),
      gstin: t("gstin", 120) || undefined,
      runner: t("name", 100),
      guardian: t("guardian", 100) || undefined,
      email: t("email", 100) || undefined,
      phone: t("phone", 20) || undefined,
      born: join(t("dob", 20), t("gender", 30)) || undefined,
      city: t("city", 80) || undefined,
      tshirt: t("tshirt", 20) || undefined,
      address: t("address", 400) || undefined,
      emergency: join(t("emergency", 120), t("emergencyPhone", 20)) || undefined,
      extra: join(minor ? parentConsentNote : "", vip ? "VIP application: call back to confirm" : "", organisation && `Organisation: ${organisation}`, t("notes", 300) && `Notes: ${t("notes", 300)}`) || undefined,
    });
    for (const [i, x] of extras.entries()) {
      const xp = priceOf(x.pkg)!;
      await saveBooking({
        orderId: `${ref}#${i + 2}`,
        order: ref,
        group: label,
        ref,
        status: "pay-later",
        at: new Date().toISOString(),
        chapter: xp.pkg.chapter,
        pkgId: xp.pkg.id,
        pkgName: xp.pkg.name,
        ...money(i + 1),
        ...fields(i + 1),
        runner: x.name,
        guardian: xp.pkg.kid ? t("guardian", 100) || t("name", 100) : undefined,
        email: t("email", 100) || undefined,
        phone: t("phone", 20) || undefined,
        born: join(x.dob, x.gender) || undefined,
        city: t("city", 80) || undefined,
        tshirt: xp.pkg.tshirt ? x.tshirt : undefined,
        address: xp.pkg.address ? x.address || t("address", 400) || undefined : undefined,
        emergency: join(t("emergency", 120), t("emergencyPhone", 20)) || undefined,
      });
    }
  } catch (err) {
    await reportError({ source: "bookings", path: "/api/bookings/request", message: `Could not save a pay-later request: ${err instanceof Error ? err.message : err}`, extra: { ref } });
    return Response.json({ error: "Not saved." }, { status: 502 });
  }
  return Response.json({ ok: true });
}

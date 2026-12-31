import { schoolFromCookie } from "@/lib/schools-groups";
import { utmFromCookie } from "@/lib/analytics";
import { isMinor, parentConsentNote, validDob } from "@/lib/age";
import { randomBytes } from "node:crypto";
import { reportError } from "@/lib/monitor";
import { cashfree, cashfreeKeys, type CashfreeOrder } from "@/lib/cashfree";
import { site } from "@/lib/content";
import { checkCoupon } from "@/lib/coupon-check";
import type { CouponRule } from "@/lib/coupons";
import { ADULT_SIZES, extraProblem, groupPrice, MAX_RUNNERS, type ExtraRunner } from "@/lib/group";
import { extrasProblem, needs, newPicksProblem, readRunnerExtras, relevantExtras, hasPin } from "@/lib/package-logic";
import { seatsLeft } from "@/lib/workshop-seats";
import { placesProblem } from "@/lib/inventory";
import { priceOf } from "@/lib/packages";
import { getReferrer, getSchool, groupsAvailable, saveGroup, saveStarted } from "@/lib/store";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";

/** How long a started payment stays open. */
const EXPIRY_MINUTES = 30;

/**
 * Creates a Cashfree order for one booking. The amount is worked out here from
 * the package id, so a changed price in the browser cannot change what is
 * charged. The booking details ride along as order tags, so every payment in
 * the Cashfree dashboard shows who it is for.
 */
export async function POST(request: Request) {
  const keys = cashfreeKeys();
  if (!keys) return Response.json({ error: "Online payment is not set up yet." }, { status: 503 });

  // Only our own booking page may start a payment: browsers always send where a request came from.
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) {
    return Response.json({ error: "Invalid request." }, { status: 403 });
  }
  // At most 8 payment attempts per visitor in 10 minutes: plenty for real retries, stops bots filling Cashfree with orders.
  if (!allow(`order:${clientIp(request)}`, 8, 10 * 60_000)) return tooMany(600);
  // A booking is a few hundred characters (a group of 10 a few thousand); refuse anything far larger.
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return Response.json({ error: "Invalid request." }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  // The hidden "website" field is left empty by people and filled in by spam bots.
  if (String(body.website ?? "").trim()) return Response.json({ error: "Invalid request." }, { status: 400 });

  const price = priceOf(String(body.pkg ?? ""));
  if (!price) return Response.json({ error: "Please choose a package." }, { status: 400 });
  if (needs(price.pkg).application) return Response.json({ error: "Black Stallion VIP is by application: please send the VIP application and our team will call you back." }, { status: 400 });
  // Every online order keeps its details in the bookings database (Cashfree's notes are too small).
  if (!groupsAvailable()) return Response.json({ error: "Online payment is not available just yet. Please try again shortly, or message us on WhatsApp." }, { status: 503 });

  const text = (k: string, max = 250) => String(body[k] ?? "").trim().slice(0, max);
  // Quick booking (Maya, 6 December 2026): only name, phone and email now; the rest is
  // filled after payment on /check-in, where the same checks run.
  const quick = body.quick === true;
  // Runners under 18 on race day must confirm a parent or guardian's permission.
  if (!quick && !validDob(text("dob", 20))) return Response.json({ error: "Please enter a valid date of birth." }, { status: 400 });
  const minor = text("dob", 20) ? isMinor(text("dob", 20)) : false;
  if (text("consent", 5) !== "on")
    return Response.json({ error: "Please tick the box to accept the participant waiver, terms and refund policy." }, { status: 400 });
  if (minor && text("parentConsent", 5) !== "on")
    return Response.json({ error: "Please tick the parent or guardian permission box." }, { status: 400 });
  const name = text("name", 100);
  const email = text("email", 100);
  const phone = text("phone", 20).replace(/\D/g, "").slice(-10);
  if (name.length < 2) return Response.json({ error: "Please enter the runner's name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  if (phone.length !== 10) return Response.json({ error: "Please enter a 10-digit mobile number." }, { status: 400 });

  // Extra runners (group booking): each with their own package in the same chapter.
  const rawExtras = Array.isArray(body.extras) ? (body.extras as Record<string, unknown>[]).slice(0, MAX_RUNNERS) : [];
  const extras: ExtraRunner[] = rawExtras.map((x) => {
    const t = (k: string, n: number) => String(x?.[k] ?? "").trim().slice(0, n);
    return { pkg: t("pkg", 40), name: t("name", 100), dob: t("dob", 20), gender: t("gender", 30), tshirt: t("tshirt", 20), address: t("address", 400) };
  });
  if (extras.length > MAX_RUNNERS - 1) return Response.json({ error: `A group booking can have up to ${MAX_RUNNERS} runners.` }, { status: 400 });
  for (const [i, x] of extras.entries()) {
    const problem = extraProblem(x, price.pkg.chapter, text("address", 400));
    if (problem) return Response.json({ error: `Runner ${i + 2}: please check ${problem}.` }, { status: 400 });
  }
  // Maya's tracker fields for each runner: shorts, pick-up, health check, workshop picks, add-on.
  const runnerPkgs = [price.pkg, ...extras.map((x) => priceOf(x.pkg)!.pkg)];
  const runnerExtras = [readRunnerExtras(body), ...rawExtras.slice(0, extras.length).map((x) => readRunnerExtras(x ?? {}))].map((x, i) => relevantExtras(runnerPkgs[i], x));
  for (const [i, p] of runnerPkgs.entries()) {
    if (needs(p).application) return Response.json({ error: `Runner ${i + 1}: Black Stallion VIP is by application, not online payment.` }, { status: 400 });
    const problem = quick ? "" : extrasProblem(p, runnerExtras[i], ADULT_SIZES);
    if (problem) return Response.json({ error: `${i ? `Runner ${i + 1}: please` : "Please"} check ${problem}.` }, { status: 400 });
  }
  if (!quick && price.pkg.address && !hasPin(text("address", 400))) return Response.json({ error: "Please add the 6-digit PIN code of the delivery address." }, { status: 400 });
  // Workshops not open for booking yet: refused before any payment. Read as sent, before the list is cut to the package.
  for (const [i, p] of runnerPkgs.entries()) {
    const held = newPicksProblem(p, { ...runnerExtras[i], workshops: readRunnerExtras(i ? (rawExtras[i - 1] ?? {}) : body).workshops });
    if (held) return Response.json({ error: i ? `Runner ${i + 1}: ${held}` : held }, { status: 409 });
  }
  // Workshop seats: refuse a pick that is already full.
  const wanted = new Map<string, number>();
  for (const x of runnerExtras) for (const w of x.workshops ?? []) wanted.set(w, (wanted.get(w) ?? 0) + 1);
  if (wanted.size) {
    const left = await seatsLeft();
    for (const [w, n] of wanted) if ((left[w] ?? 0) < n) return Response.json({ error: `The workshop "${w}" is full. Please choose another.` }, { status: 400 });
  }
  // A coupon code, checked here again (never trust the browser's discount).
  const pkgIds = [price.pkg.id, ...extras.map((x) => x.pkg)];
  // Sold out, or not enough places left for the whole group (developer guide 6).
  const full = await placesProblem(pkgIds).catch(() => null);
  if (full) return Response.json({ error: full }, { status: 409 });
  let rule: CouponRule | null = null;
  if (text("coupon", 40)) {
    const checked = await checkCoupon(text("coupon", 40), pkgIds);
    if ("error" in checked) return Response.json({ error: `Coupon: ${checked.error}` }, { status: 400 });
    rule = checked.rule;
  }
  const group = groupPrice(pkgIds, rule, runnerExtras.map((x) => x.addOn));
  if (!group) return Response.json({ error: "Please choose a package." }, { status: 400 });

  // Came through a runner's invite page (/r/<code>)? Not counted when people invite themselves.
  const via = (request.headers.get("cookie") ?? "").match(/(?:^|;\s*)sm_ref=([a-z0-9]{4,12})/)?.[1];
  const referrer = via ? await getReferrer(via).catch(() => null) : null;
  const referredBy = referrer && referrer.email !== email.toLowerCase() ? referrer.code : undefined;

  // Came through a school's link (/s/<code>)? Counted for that school; its name fills "Organisation" if left empty.
  const schoolCode = schoolFromCookie(request.headers.get("cookie"));
  const school = schoolCode ? await getSchool(schoolCode).catch(() => null) : null;
  const organisation = text("organisation", 120) || school?.name || "";

  const ref = /^SM-[A-Z0-9]{2,12}$/.test(text("ref", 20)) ? text("ref", 20) : "SM-WEB";
  // Unique per attempt, so trying again after a failed payment starts a fresh order.
  const orderId = `${ref}-${randomBytes(3).toString("hex")}`;

  // Cashfree takes up to 10 tags of up to 255 characters; together they hold the whole booking.
  const join = (...parts: string[]) => parts.filter(Boolean).join(", ").slice(0, 255);
  const candidate: Record<string, string> = {
    ref,
    pkg: price.pkg.id,
    runner: name,
    guardian: text("guardian", 100),
    born: join(text("dob", 20), text("gender", 30)),
    city: text("city", 80),
    tshirt: text("tshirt", 20),
    address: text("address", 255),
    emergency: join(text("emergency", 120), text("emergencyPhone", 20)),
    extra: join(minor ? parentConsentNote : "", organisation && `Organisation: ${organisation}`, text("notes", 200) && `Notes: ${text("notes", 200)}`),
  };
  {
    // The runners live in the bookings database; the order notes keep the essentials.
    for (const k of ["born", "tshirt", "address"]) delete candidate[k];
    candidate.snap = "1";
    if (extras.length) candidate.group = String(extras.length + 1);
    if (rule) candidate.coupon = rule.code;
  }
  const tags = Object.fromEntries(Object.entries(candidate).filter(([, v]) => v));

  // Checkout runs on Cashfree's own page, which sends the runner back here (any https copy of the
  // site, so the private test copy works too). Cashfree's payment notice goes only to the live site.
  const origin = request.headers.get("origin") ?? "";
  const live = origin === new URL(site.url).origin;
  const orderMeta = origin.startsWith("https://")
    ? { return_url: `${origin}/booking?order=${orderId}`, ...(live ? { notify_url: `${origin}/api/payments/webhook` } : {}) }
    : undefined;

  try {
    {
      const mainAddress = text("address", 400);
      await saveGroup(orderId, {
        createdAt: new Date().toISOString(),
        waiverAt: new Date().toISOString(),
        referredBy,
        utm: utmFromCookie(request.headers.get("cookie")),
        school: school?.code,
        // Details still to come on /check-in.
        detailsDue: quick || undefined,
        coupon: rule ?? undefined,
        gstin: text("gstin", 120) || undefined,
        runners: [
          {
            pkgId: price.pkg.id,
            price: price.pkg.price,
            name,
            guardian: text("guardian", 100) || undefined,
            born: join(text("dob", 20), text("gender", 30)),
            tshirt: text("tshirt", 20) || undefined,
            address: mainAddress || undefined,
            ...runnerExtras[0],
          },
          ...extras.map((x, i) => {
            const p = priceOf(x.pkg)!.pkg;
            return {
              ...runnerExtras[i + 1],
              pkgId: x.pkg,
              price: p.price,
              name: x.name,
              // A child in the group: the person booking is their parent or guardian.
              guardian: p.kid ? text("guardian", 100) || name : undefined,
              born: join(x.dob, x.gender),
              tshirt: p.tshirt ? x.tshirt : undefined,
              address: p.address ? x.address || mainAddress || undefined : undefined,
            };
          }),
        ],
      });
    }
    const order = await cashfree<CashfreeOrder>("/orders", {
      method: "POST",
      body: {
        order_id: orderId,
        order_amount: group.total,
        order_currency: "INR",
        customer_details: {
          customer_id: `c${phone}`,
          customer_name: (body.guardian ? text("guardian", 100) : name).padEnd(3, "."),
          customer_email: email,
          customer_phone: phone,
        },
        order_meta: orderMeta,
        order_expiry_time: new Date(Date.now() + EXPIRY_MINUTES * 60_000).toISOString(),
        order_note: `Stallion Marathon ${ref}: ${extras.length ? `group of ${extras.length + 1}` : price.pkg.name}${rule ? `, coupon ${rule.code}` : ""}`.slice(0, 200),
        order_tags: tags,
      },
    });
    if (!order.payment_session_id) throw new Error("no payment_session_id");
    // Remembered for one reminder email if the payment is not finished (never stops the payment).
    await saveStarted({
      orderId: order.order_id,
      ref,
      name: body.guardian ? text("guardian", 100) : name,
      email,
      pkgId: price.pkg.id,
      pkgName: extras.length ? `${extras.length + 1} runners` : price.pkg.name,
      total: group.total,
      at: new Date().toISOString(),
    }).catch(() => {});
    console.log(`[payments] order ${order.order_id} created: ${extras.length ? `group of ${extras.length + 1}` : price.pkg.id} ₹${group.total}`);
    return Response.json({ orderId: order.order_id, sessionId: order.payment_session_id, mode: keys.mode, total: group.total });
  } catch (err) {
    await reportError({ source: "payments", path: "/api/payments/order", message: `Could not create a Cashfree order: ${err instanceof Error ? err.message : err}`, extra: { package: price.pkg.id } });
    return Response.json({ error: "Could not start the payment. Please try again, or send your booking on WhatsApp." }, { status: 502 });
  }
}


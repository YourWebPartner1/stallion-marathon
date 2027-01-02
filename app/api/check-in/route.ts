import { isMinor, parentConsentNote, validDob } from "@/lib/age";
import { validCheckinToken } from "@/lib/checkin";
import { checkOrder, loadPaidBooking, recordPaid } from "@/lib/confirm-booking";
import { site } from "@/lib/content";
import { ADULT_SIZES, GENDERS, KID_SIZES } from "@/lib/group";
import { sendMail, teamAddress } from "@/lib/mail";
import { reportError } from "@/lib/monitor";
import { currentWorkshop, extraCount, extrasProblem, hasPin, heldProblem, picksRequired, readRunnerExtras, relevantExtras } from "@/lib/package-logic";
import { nameWithKm, priceOf } from "@/lib/packages";
import { allow, clientIp } from "@/lib/rate-limit";
import { loadGroup, saveGroup } from "@/lib/store";
import { seatsLeft } from "@/lib/workshop-seats";

/**
 * The "complete your details" form (/check-in) posts here (Maya, 6 December
 * 2026: book with name, phone and email; add the rest afterwards). The link's
 * signature proves it came from the booking's own confirmation, the order must
 * be paid, and the same checks as the old long form run here. The details are
 * kept with the order's saved runners, so every later re-check of the payment
 * keeps them, and the admin list and master sheet update at once.
 */
export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  if (!allow(`checkin:${clientIp(request)}`, 20, 10 * 60_000)) return Response.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return Response.json({ error: "Invalid request." }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const t = (k: string, n = 250) => String(body[k] ?? "").trim().slice(0, n);
  const order = t("order", 60);
  if (!validCheckinToken(order, t("t", 40))) return Response.json({ error: "This link is not valid. Please use the link from your confirmation email." }, { status: 403 });

  const stored = await loadGroup(order);
  const first = stored?.runners[0];
  const pkg = first ? priceOf(first.pkgId)?.pkg : null;
  if (!stored || !first || !pkg) return Response.json({ error: "We could not find this booking." }, { status: 404 });
  const { paid } = await checkOrder(order).catch(() => ({ paid: false }));
  if (!paid) return Response.json({ error: "This booking is not paid yet." }, { status: 400 });

  // The same checks as the full booking form.
  const dob = t("dob", 20);
  if (!validDob(dob)) return Response.json({ error: "Please enter a valid date of birth." }, { status: 400 });
  const minor = isMinor(dob);
  if (minor && t("parentConsent", 5) !== "on") return Response.json({ error: "Please tick the parent or guardian permission box." }, { status: 400 });
  const gender = t("gender", 30);
  if (!GENDERS.includes(gender)) return Response.json({ error: "Please choose a gender." }, { status: 400 });
  const city = t("city", 80);
  if (city.length < 2) return Response.json({ error: "Please enter your city." }, { status: 400 });
  const guardian = t("guardian", 100);
  if (pkg.kid && guardian.length < 2) return Response.json({ error: "Please enter the parent or guardian's name." }, { status: 400 });
  const tshirt = t("tshirt", 20);
  if (pkg.tshirt && !(pkg.kid ? KID_SIZES : ADULT_SIZES).includes(tshirt)) return Response.json({ error: "Please choose a T-shirt size." }, { status: 400 });
  const pin = t("pin", 6);
  const street = t("address", 400);
  const address = pin && !street.includes(pin) ? `${street}${street ? ", " : ""}PIN ${pin}` : street;
  if (pkg.address && !hasPin(address)) return Response.json({ error: "Please add the delivery address with its 6-digit PIN code." }, { status: 400 });
  const emergency = t("emergency", 120);
  const emergencyPhone = t("emergencyPhone", 20);
  if (emergency.length < 2 || emergencyPhone.replace(/\D/g, "").length < 8) return Response.json({ error: "Please add an emergency contact name and phone." }, { status: 400 });
  // Workshops and tracker fields; the workshop add-on was decided (and paid) at booking.
  const extras = relevantExtras(pkg, { ...readRunnerExtras(body), addOn: extraCount(pkg, first.addOn) });
  const problem = extrasProblem(pkg, extras, ADULT_SIZES);
  if (problem) return Response.json({ error: `Please check ${problem}.` }, { status: 400 });
  // Not open for booking yet, unless this booking already has it.
  const held = heldProblem(extras.workshops, first.workshops, picksRequired(pkg, extras.addOn)).replace(", or choose later at web check-in", "");
  if (held) return Response.json({ error: held }, { status: 409 });
  if (extras.workshops?.length && !stored.detailsAt) {
    // Workshops chosen while booking already hold this runner's seat.
    const left = await seatsLeft();
    const full = extras.workshops.find((w) => !first.workshops?.some((x) => currentWorkshop(x) === w) && (left[w] ?? 0) < 1);
    if (full) return Response.json({ error: `The workshop "${full}" is full. Please choose another.` }, { status: 400 });
  }

  const organisation = t("organisation", 120);
  const notes = t("notes", 300);
  stored.runners[0] = {
    ...first,
    guardian: pkg.kid ? guardian : first.guardian,
    born: `${dob}, ${gender}`,
    tshirt: pkg.tshirt ? tshirt : undefined,
    address: pkg.address ? address : undefined,
    distance: extras.distance,
    shorts: extras.shorts,
    pickup: extras.pickup,
    health: extras.health,
    // A workshop chosen under its earlier title keeps that title in the booking.
    workshops: extras.workshops?.map((w) => first.workshops?.find((x) => currentWorkshop(x) === w) ?? w),
    attend: extras.attend,
  };
  stored.city = city;
  stored.emergency = `${emergency}, ${emergencyPhone}`;
  stored.extra = [minor ? parentConsentNote : "", organisation && `Organisation: ${organisation}`, notes && `Notes: ${notes}`].filter(Boolean).join(", ") || undefined;
  if (t("gstin", 120)) stored.gstin = t("gstin", 120);
  stored.detailsAt = new Date().toISOString();

  try {
    await saveGroup(order, stored);
    const booking = await loadPaidBooking(order);
    if (booking) await recordPaid(booking);
    const lines = [
      ["Booking", order.replace(/-[0-9a-f]{6}$/, "")],
      ["Package", nameWithKm(pkg)],
      ["Runner", first.name],
      ...(pkg.kid ? [["Parent or guardian", guardian]] : []),
      ["Date of birth, gender", `${dob}, ${gender}`],
      ["City", city],
      ...(pkg.tshirt ? [["T-shirt", tshirt]] : []),
      ...(pkg.address ? [["Delivery address", address]] : []),
      ...(extras.distance ? [["Race distance", extras.distance]] : []),
      ...(extras.shorts ? [["Shorts", extras.shorts]] : []),
      ...(extras.pickup ? [["Pick-up and drop", extras.pickup]] : []),
      ...(extras.health ? [["Health check", extras.health]] : []),
      ...(extras.workshops?.length ? [["Workshops", extras.workshops.join(", ")]] : []),
      ...(extras.attend ? [["Workshop: online or in person", extras.attend]] : []),
      ["Emergency contact", `${emergency}, ${emergencyPhone}`],
      ...(stored.extra ? [["Notes", stored.extra]] : []),
    ] as [string, string][];
    await sendMail({
      to: teamAddress(),
      subject: `Runner details received: ${first.name} (${nameWithKm(pkg)})`.slice(0, 160),
      text: ["Runner details received from the website.", "", ...lines.map(([k, v]) => `${k}: ${v}`)].join("\n"),
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1e1146"><p><strong>Runner details received</strong> from the website.</p><table cellpadding="6" style="border-collapse:collapse">${lines
        .map(([k, v]) => `<tr><td style="color:#6b5a99;vertical-align:top">${k.replace(/</g, "&lt;")}</td><td>${v.replace(/</g, "&lt;")}</td></tr>`)
        .join("")}</table></div>`,
    }).catch(() => {});
    return Response.json({ ok: true });
  } catch (err) {
    await reportError({ source: "check-in", path: "/api/check-in", message: `Could not save runner details: ${err instanceof Error ? err.message : err}`, extra: { order } });
    return Response.json({ error: "Could not save your details. Please try again, or message us on WhatsApp." }, { status: 500 });
  }
}

import { esc, shell } from "@/lib/booking-email";
import { dates, site, virtualSubmitBy } from "@/lib/content";
import { priceOf } from "@/lib/packages";
import { listBookings, type BookingRecord, type Delivery, type RunResult } from "@/lib/store";

/**
 * Virtual Run results in the runner area (developer guide 4.13): runners send
 * their time and a screenshot between the start of the run and the deadline;
 * the team approves or rejects each one; approved runners download a certificate.
 */
export const RESULTS_OPEN = dates.virtualStart; // 1 February 2027, 00:00 India
// [Maya to give the last date to send proof.] Until then the form stays open a week past the run, so nobody is shut out.
export const RESULTS_CLOSE = "2027-02-14T23:59:59+05:30";

/** Whether results can be sent now. A test machine is always open, so it can be tried. */
export function resultsWindow(now = Date.now()): "before" | "open" | "closed" {
  if (process.env.VERCEL !== "1") return "open";
  if (now < Date.parse(RESULTS_OPEN)) return "before";
  return now <= Date.parse(RESULTS_CLOSE) ? "open" : "closed";
}

/** A runner's paid booking rows (one per runner, so a group shows each person). */
export async function bookingsFor(email: string): Promise<BookingRecord[]> {
  const e = email.toLowerCase();
  return (await listBookings())
    .filter((b) => b.status === "paid" && (b.email ?? "").toLowerCase() === e)
    .sort((a, b) => a.at.localeCompare(b.at));
}

/** "10 km" for a Virtual Run package. */
export const distanceFor = (pkgId: string) => priceOf(pkgId)?.pkg.detail ?? "";

/**
 * Horsepower score (developer guide 7, P3): a fun, shareable number from an
 * approved result. Your average speed in km/h, times ten: 10 km in an hour is
 * 100 HP. The Two-Day Stallion counts its full 50 km.
 */
export function horsepower(distance: string, time: string): number | null {
  const km = Number((distance.match(/(\d+(?:\.\d+)?)\s*km total/) ?? distance.match(/(\d+(?:\.\d+)?)\s*km/))?.[1]);
  const [h, m, s] = time.split(":").map(Number);
  const hours = h + m / 60 + s / 3600;
  if (!km || !hours) return null;
  return Math.round((km / hours) * 10);
}

export const validTime = (t: string) => /^\d{1,2}:[0-5]\d:[0-5]\d$/.test(t) && t !== "0:00:00" && t !== "00:00:00";

const p = (s: string) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#3d3366">${s}</p>`;
const button = (href: string, label: string) =>
  `<p style="margin:8px 0 20px"><a href="${href}" style="display:inline-block;background:#c6f432;color:#1e1146;padding:14px 22px;text-decoration:none;font-weight:bold">${esc(label)}</a></p>`;
const signOff = `<p style="margin:0;font-size:16px;font-style:italic;color:#3b1f8e">How's your horsepower?</p>`;
const first = (name: string) => (name.split(" ")[0] || "runner").trim();

export function signInEmail(to: string, link: string) {
  const subject = "Your sign-in link for My Run · Stallion Marathon";
  return {
    to,
    subject,
    html: shell(
      subject,
      `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">Sign in to My Run</h1>${p("Tap the button to see your booking, send your Virtual Run result and download your certificate.")}${button(link, "Sign in to My Run")}${p("The link works for 30 minutes. If you did not ask for it, you can ignore this email.")}${signOff}`,
    ),
    text: `Sign in to My Run (link works for 30 minutes): ${link}\n\nIf you did not ask for it, ignore this email.`,
  };
}

/** Tells the runner their kit is on its way, with the courier and tracking number. */
export function shippedEmail(b: BookingRecord, d: Delivery) {
  const subject = "Your Stallion kit is on its way";
  const track = d.tracking ? (/^https:\/\//.test(d.tracking) ? `<a href="${esc(d.tracking)}" style="color:#3b1f8e">${esc(d.tracking)}</a>` : `<strong>${esc(d.tracking)}</strong>`) : "";
  const what = b.chapter === "virtual" ? "Your Virtual Run kit" : "Your Race Day BIB";
  return {
    to: b.email ?? "",
    subject,
    html: shell(
      subject,
      `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">It's on its way, ${esc(first(b.runner))}.</h1>${p(`${what} (${esc(b.pkgName)}, booking ${esc(b.ref)}) has been sent to the address you gave us.`)}${d.courier || track ? p(`${d.courier ? `Courier: <strong>${esc(d.courier)}</strong><br>` : ""}${track ? `Tracking: ${track}` : ""}`) : ""}${p(`Not arrived in a week? WhatsApp us on ${esc(site.whatsappDisplay)} with your booking number.`)}${button(`${site.url}/my-run`, "Open My Run")}${signOff}`,
    ),
    text: `${what} has been sent.${d.courier ? ` Courier: ${d.courier}.` : ""}${d.tracking ? ` Tracking: ${d.tracking}.` : ""} Booking ${b.ref}. Questions? WhatsApp ${site.whatsappDisplay}.`,
  };
}

export function receivedEmail(r: RunResult) {
  const subject = `We got your result: ${r.distance} in ${r.time}`;
  return {
    to: r.email,
    subject,
    html: shell(
      subject,
      `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">Result received, ${esc(first(r.runner))}.</h1>${p(`Your ${esc(r.distance)} Virtual Run in <strong>${esc(r.time)}</strong> is with our team for a quick check. We will email you when it is approved, and then your certificate is ready to download.`)}${p(virtualSubmitBy ? `You can change it on My Run until ${esc(virtualSubmitBy)}.` : "You can still change it on My Run.")}${button(`${site.url}/my-run`, "Open My Run")}${signOff}`,
    ),
    text: `Result received: ${r.distance} in ${r.time}. We will email you when it is approved. ${site.url}/my-run`,
  };
}

export function reviewedEmail(r: RunResult) {
  const ok = r.status === "approved";
  const subject = ok ? "Approved: your Stallion certificate is ready" : "Please check your Virtual Run result";
  const body = ok
    ? `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">You did it, ${esc(first(r.runner))}.</h1>${p(`Your ${esc(r.distance)} Virtual Run in <strong>${esc(r.time)}</strong> is approved. Your finisher's certificate is ready on My Run.`)}${button(`${site.url}/my-run`, "Download my certificate")}`
    : `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">We need another look, ${esc(first(r.runner))}.</h1>${p(`We could not approve your ${esc(r.distance)} result yet.${r.reason ? ` Reason: <strong>${esc(r.reason)}</strong>` : ""}`)}${p(`Please send it again on My Run${virtualSubmitBy ? ` before ${esc(virtualSubmitBy)}` : " as soon as you can"}. Questions? WhatsApp ${esc(site.whatsappDisplay)}.`)}${button(`${site.url}/my-run`, "Send my result again")}`;
  return {
    to: r.email,
    subject,
    html: shell(subject, `${body}${signOff}`),
    text: ok
      ? `Approved: your ${r.distance} in ${r.time}. Download your certificate: ${site.url}/my-run`
      : `We could not approve your result yet.${r.reason ? ` Reason: ${r.reason}.` : ""} Please send it again: ${site.url}/my-run`,
  };
}

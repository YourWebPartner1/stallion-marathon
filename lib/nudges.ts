import { esc, shell } from "@/lib/booking-email";
import { site } from "@/lib/content";
import { priceOf, queryForPkg } from "@/lib/packages";
import type { BookingRecord, StartedOrder } from "@/lib/store";

/**
 * Abandoned-booking reminder (developer guide 4.2 and 6): one friendly email to
 * someone who opened the payment more than an hour ago and has not paid since.
 * Each email address gets it once, ever.
 */
export const NUDGE_AFTER_MS = 60 * 60_000;
export const NUDGE_WITHIN_MS = 48 * 3600_000;

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** The people to remind: the latest unfinished order per email, unless they paid after starting it. */
export function toNudge(started: StartedOrder[], bookings: BookingRecord[]) {
  const paidAt = new Map<string, number>();
  for (const b of bookings) {
    if (b.status !== "paid" || !b.email) continue;
    const e = b.email.trim().toLowerCase();
    paidAt.set(e, Math.max(paidAt.get(e) ?? 0, Date.parse(b.at) || 0));
  }
  const latest = new Map<string, StartedOrder>();
  for (const o of started) {
    const e = o.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) continue;
    const prev = latest.get(e);
    if (!prev || o.at > prev.at) latest.set(e, o);
  }
  return [...latest.entries()]
    .filter(([e, o]) => (paidAt.get(e) ?? 0) < Date.parse(o.at) - 60_000)
    .map(([email, o]) => ({ ...o, email }));
}

export function nudgeEmail(o: StartedOrder) {
  const pkg = priceOf(o.pkgId)?.pkg;
  const single = !/runners$/.test(o.pkgName);
  const link = `${site.url}/book${single && pkg && !pkg.hidden ? `?${queryForPkg(pkg)}` : ""}#booking`;
  const first = (o.name.split(" ")[0] || "there").trim();
  const chapter = pkg?.chapter === "virtual" ? "the Virtual Run (1 to 7 February 2027)" : "Race Day (14 March 2027)";
  const subject = "You were almost in: finish your Stallion Marathon booking";
  const html = shell(
    subject,
    `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">You were almost in, ${esc(first)}.</h1>
<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#3d3366">You started booking <strong>${esc(o.pkgName)}</strong> for ${esc(chapter)}, but the payment was not finished, so your place is not booked yet.</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5;color:#3d3366">It takes a minute to finish: UPI, cards and net banking all work. Total with GST: <strong>${rupees(o.total)}</strong>.</p>
<p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#c6f432;color:#1e1146;padding:14px 22px;text-decoration:none;font-weight:bold">Finish my booking</a></p>
<p style="margin:0 0 14px;font-size:14px;line-height:1.5;color:#6b5a99">Had a problem paying? Reply to this email or WhatsApp us on ${esc(site.whatsappDisplay)}, and we will help. If money left your account but you see no booking, it is refunded automatically by your bank, or write to us with reference ${esc(o.ref)}.</p>
<p style="margin:0;font-size:16px;font-style:italic;color:#3b1f8e">How's your horsepower?</p>`,
  );
  const text = [
    `You were almost in, ${first}.`,
    "",
    `You started booking ${o.pkgName} for ${chapter}, but the payment was not finished, so your place is not booked yet.`,
    `Total with GST: ${rupees(o.total)}. Finish your booking: ${link}`,
    "",
    `Had a problem paying? Reply to this email or WhatsApp ${site.whatsappDisplay}. Reference ${o.ref}.`,
    "",
    "How's your horsepower?",
  ].join("\n");
  return { to: o.email, subject, html, text };
}

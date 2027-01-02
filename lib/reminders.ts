import { esc, shell } from "@/lib/booking-email";
import { checkinUrl } from "@/lib/checkin";
import { site, venue, virtualAppsLine, virtualSubmitHow, virtualWinnersLine } from "@/lib/content";
import type { BookingRecord } from "@/lib/store";

/**
 * Reminder emails (developer guide 6): 7 days before, the day before and the
 * morning of each run, to every paid booking of that run. A daily job
 * (/api/cron/reminders, see vercel.json) sends the ones due that day (India time).
 */
export type Reminder = {
  id: string;
  chapter: "virtual" | "official";
  /** India date it goes out, YYYY-MM-DD. */
  on: string;
  subject: string;
  heading: string;
  lines: string[];
};

const raceDayDetails = "Start time, BIB collection and route details will be shared with you before race day.";

export const reminders: Reminder[] = [
  {
    id: "virtual-7d",
    chapter: "virtual",
    on: "2027-01-25",
    subject: "One week to go: the Stallion Virtual Run starts 1 February",
    heading: "One week to go.",
    lines: [
      "The Virtual Run opens on Monday 1 February 2027. Run your distance any day from 1 to 7 February, anywhere you like.",
      "Use this week for a couple of easy runs, and pick your route.",
      virtualAppsLine,
      virtualSubmitHow,
    ],
  },
  {
    id: "virtual-1d",
    chapter: "virtual",
    on: "2027-01-31",
    subject: "Tomorrow: the Stallion Virtual Run opens",
    heading: "Tomorrow, the run opens.",
    lines: [
      "From tomorrow, 1 February, until 7 February 2027, run your distance whenever it suits you.",
      virtualAppsLine,
      virtualSubmitHow,
    ],
  },
  {
    id: "virtual-0d",
    chapter: "virtual",
    on: "2027-02-01",
    subject: "It's open: run your Stallion Virtual Run",
    heading: "It's open. Go run.",
    lines: [
      "The Virtual Run is live from today until 7 February 2027.",
      virtualAppsLine,
      virtualSubmitHow,
      virtualWinnersLine,
    ],
  },
  {
    id: "race-7d",
    chapter: "official",
    on: "2027-03-07",
    subject: "One week to Race Day: Stallion Marathon, 14 March",
    heading: "One week to Race Day.",
    lines: [
      `Race Day is ${venue.date} at ${venue.fullName}, Hyderabad.`,
      raceDayDetails,
      "Keep your training easy this week, and sleep well.",
    ],
  },
  {
    id: "race-1d",
    chapter: "official",
    on: "2027-03-13",
    subject: "Tomorrow is Race Day: Stallion Marathon",
    heading: "Tomorrow, you run behind the Stallion.",
    lines: [
      `See you tomorrow, ${venue.date}, at ${venue.fullName}.`,
      "Lay out your BIB, T-shirt, shoes and a water bottle tonight, and come early.",
      "Follow the marshals at the start: the horse and rider lead the way.",
    ],
  },
  {
    id: "race-0d",
    chapter: "official",
    on: "2027-03-14",
    subject: "Race morning: see you at the start",
    heading: "It's Race Day.",
    lines: [`Today at ${venue.fullName}. Bring your BIB, and follow the marshals at the start.`, "Run well, and enjoy every hoofbeat."],
  },
];

/** Today's date in India, YYYY-MM-DD. */
export const indiaToday = (now = new Date()) => new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

/** One email per person per run: the paid bookings of that run, grouped by email address. */
export function recipients(bookings: BookingRecord[], chapter: Reminder["chapter"]) {
  const byEmail = new Map<string, { email: string; name: string; order: string; ref: string; detailsDue: boolean }>();
  for (const b of bookings) {
    if (b.status !== "paid" || b.chapter !== chapter || !b.email) continue;
    const email = b.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    const order = b.order ?? b.orderId.split("#")[0];
    const seen = byEmail.get(email);
    const name = (b.guardian || b.runner || "").split(" ")[0] || "runner";
    if (!seen) byEmail.set(email, { email, name, order, ref: b.ref, detailsDue: Boolean(b.detailsDue) });
    else if (b.detailsDue && !seen.detailsDue) byEmail.set(email, { ...seen, order, ref: b.ref, detailsDue: true });
  }
  return [...byEmail.values()];
}

export function reminderEmail(r: Reminder, to: { email: string; name: string; order: string; ref: string; detailsDue: boolean }) {
  const booking = `${site.url}/booking?order=${encodeURIComponent(to.order)}`;
  const details = to.detailsDue ? checkinUrl(to.order) : null;
  const html = shell(
    r.subject,
    `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">${esc(r.heading)}</h1>
<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#3d3366">Hi ${esc(to.name)},</p>
${r.lines.map((l) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:#3d3366">${esc(l)}</p>`).join("")}${
      details
        ? `<div style="border:2px solid #3b1f8e;padding:16px;margin:8px 0 20px"><p style="margin:0 0 10px;font-size:16px;line-height:1.5;color:#1e1146"><strong>Your details are still missing.</strong> We need them before the run. It takes about 2 minutes.</p><a href="${details}" style="display:inline-block;background:#c6f432;color:#1e1146;padding:12px 18px;text-decoration:none;font-weight:bold">Complete your details</a></div>`
        : ""
    }
<p style="margin:8px 0 20px"><a href="${booking}" style="display:inline-block;background:#3b1f8e;color:#f8f3fe;padding:12px 18px;text-decoration:none;font-weight:bold">View your booking (${esc(to.ref)})</a></p>
<p style="margin:0;font-size:16px;font-style:italic;color:#3b1f8e">How's your horsepower?</p>`,
  );
  const text = [
    r.heading,
    "",
    `Hi ${to.name},`,
    "",
    ...r.lines,
    "",
    ...(details ? [`Your details are still missing. Complete them here (about 2 minutes): ${details}`, ""] : []),
    `Your booking (${to.ref}): ${booking}`,
    "",
    "How's your horsepower?",
    `Questions? ${site.email} · WhatsApp ${site.whatsappDisplay}`,
  ].join("\n");
  return { to: to.email, subject: r.subject, html, text };
}

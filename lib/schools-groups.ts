import { randomBytes } from "node:crypto";
import { esc, shell } from "@/lib/booking-email";
import { site } from "@/lib/content";
import type { Mail } from "@/lib/mail";
import type { School } from "@/lib/store";

export const SCHOOL_COOKIE = "sm_school";
export const newSchoolCode = () => {
  const n = randomBytes(5).readUIntBE(0, 5);
  return n.toString(36).padStart(7, "0").slice(0, 7);
};
export const newSchoolKey = () => randomBytes(18).toString("base64url");
export const schoolLink = (s: School, base = site.url) => `${base}/s/${s.code}`;
export const coordinatorLink = (s: School, base = site.url) => `${base}/s/${s.code}/students?k=${s.key}`;

/** Reads the school code from a Cookie header. */
export const schoolFromCookie = (cookie: string | null) => (cookie ?? "").match(/(?:^|;\s*)sm_school=([a-z0-9]{4,12})/)?.[1];

/** The coordinator's welcome email: the link for students, and their own private page. */
export function coordinatorEmail(s: School, base = site.url): Mail {
  const share = schoolLink(s, base);
  const own = coordinatorLink(s, base);
  const html = shell(
    `Your Stallion Marathon link for ${s.name}`,
    `<p style="margin:0 0 16px">Dear ${esc(s.coordinator)},</p>
<p style="margin:0 0 16px">Thank you for bringing <strong>${esc(s.name)}</strong> to the Stallion Marathon. Here is everything you need:</p>
<p style="margin:0 0 6px"><strong>1. The link for your students and parents</strong></p>
<p style="margin:0 0 16px"><a href="${share}" style="color:#3b1f8e">${share}</a><br>Share it on the class WhatsApp group. Everyone who books through it is counted for ${esc(s.name)}.</p>
<p style="margin:0 0 6px"><strong>2. Your own page (keep it private)</strong></p>
<p style="margin:0 0 16px"><a href="${own}" style="color:#3b1f8e">${own}</a><br>See who has booked, and send us a whole class list at once if the school is paying together.</p>
<p style="margin:0">How's your horsepower?<br>The Stallion Marathon team</p>`,
  );
  const text = `Dear ${s.coordinator},\n\nLink for students and parents: ${share}\nYour private page: ${own}\n\nThe Stallion Marathon team`;
  return { to: s.email, subject: `Your Stallion Marathon link for ${s.name}`, html, text, replyTo: site.email ?? undefined };
}

/**
 * Reads a class list pasted or uploaded as CSV (name, class, parent phone…).
 * Returns the rows (header kept if it looks like one), at most 500.
 */
export function parseList(raw: string): string[][] {
  return raw
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 501)
    .map((l) => (l.includes("\t") ? l.split("\t") : l.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)).map((c) => c.replace(/^"|"$/g, "").trim().slice(0, 120)));
}

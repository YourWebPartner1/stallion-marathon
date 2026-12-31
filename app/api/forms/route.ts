import { bookableTitles, NOT_OPEN } from "@/lib/book-slots";
import { site } from "@/lib/content";
import { sendMail, teamAddress } from "@/lib/mail";
import { reportError } from "@/lib/monitor";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * The website forms (Maya's change brief, 30 November 2026: "forms go to the
 * right inbox"). Each form's answers are emailed
 * to support@. The visitor's email, when given, is set as Reply-To so the team can answer directly.
 */
const INBOX = {
  volunteer: { to: teamAddress, title: "Volunteer sign-up" },
  school: { to: teamAddress, title: "Schools & Colleges registration" },
  workshop: { to: teamAddress, title: "Workshop seat request" },
  adoption: { to: teamAddress, title: "Adoption drive sign-up" },
  sponsor: { to: teamAddress, title: "Sponsorship quote request" },
} as const;

/** The other lines of a workshop seat request (components/register-form.tsx). */
const SEAT_LINES = ["How many people", "Full name", "Phone", "Email"];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  if (!allow(`forms:${clientIp(request)}`, 6, 10 * 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return Response.json({ error: "Invalid request." }, { status: 413 });

  let body: { kind?: unknown; lines?: unknown; website?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  // Robots fill the hidden "website" field; people never see it.
  if (String(body.website ?? "").trim()) return Response.json({ error: "Invalid request." }, { status: 400 });
  const kind = String(body.kind ?? "") as keyof typeof INBOX;
  const inbox = INBOX[kind];
  if (!inbox || !Array.isArray(body.lines)) return Response.json({ error: "Invalid request." }, { status: 400 });

  const lines = (body.lines as unknown[])
    .slice(0, 40)
    .map((l) => (Array.isArray(l) ? [String(l[0] ?? "").slice(0, 80).trim(), String(l[1] ?? "").slice(0, 800).trim()] : ["", ""]))
    .filter(([k, v]) => k && v);
  if (lines.length < 2) return Response.json({ error: "Please fill in the form." }, { status: 400 });

  // A workshop seat request names its workshops, one line each. Only the ones open for booking are taken,
  // the same as when paying online.
  if (kind === "workshop") {
    const asked = lines.map(([k]) => k).filter((k) => !SEAT_LINES.includes(k));
    const closed = asked.find((k) => !bookableTitles().includes(k));
    if (closed) return Response.json({ error: `${closed}: ${NOT_OPEN.toLowerCase()}. Please choose another workshop.` }, { status: 409 });
    if (!asked.length) return Response.json({ error: "Please choose at least one workshop." }, { status: 409 });
  }

  const value = (re: RegExp) => lines.find(([k]) => re.test(k))?.[1] ?? "";
  const email = value(/e-?mail/i);
  const who = value(/name|coordinator/i) || value(/company|organisation|institution/i) || "the website";
  const replyTo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;

  const text = [`${inbox.title}, sent from ${site.url}`, "", ...lines.map(([k, v]) => `${k}: ${v}`)].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1e1146"><p style="margin:0 0 12px"><strong>${esc(inbox.title)}</strong>, sent from the Stallion Marathon website.</p><table cellpadding="6" style="border-collapse:collapse">${lines
    .map(([k, v]) => `<tr><td style="color:#6b5a99;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join("")}</table>${replyTo ? `<p style="color:#6b5a99">Reply to this email to answer ${esc(who)} directly.</p>` : ""}</div>`;

  try {
    const result = await sendMail({ to: inbox.to(), subject: `Website: ${inbox.title} from ${who}`.slice(0, 160), text, html, replyTo });
    // Without email set up (local testing) the visitor is sent to WhatsApp instead.
    if (!result.sent) return Response.json({ ok: false, reason: "mail-off" });
    // A short confirmation to the visitor (developer guide 3.7). Never stops the form if it fails.
    if (replyTo) {
      const thanks = `Thank you, ${who}. We have received your ${inbox.title.toLowerCase().replace("schools & colleges", "Schools & Colleges")} and our team will get back to you soon.`;
      await sendMail({
        to: replyTo,
        subject: `We got it: your ${inbox.title} for Stallion Marathon`.slice(0, 160),
        text: [thanks, "", "What you sent us:", ...lines.map(([k, v]) => `${k}: ${v}`), "", `Questions? Write to ${site.email} or WhatsApp ${site.whatsappDisplay}.`, "", "How's your horsepower?", "Team Stallion Marathon"].join("\n"),
        html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1e1146"><p>${esc(thanks)}</p><p style="color:#6b5a99;margin:16px 0 6px">What you sent us:</p><table cellpadding="6" style="border-collapse:collapse">${lines
          .map(([k, v]) => `<tr><td style="color:#6b5a99;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
          .join("")}</table><p>Questions? Write to <a href="mailto:${site.email}">${site.email}</a> or WhatsApp ${esc(site.whatsappDisplay)}.</p><p style="font-style:italic;color:#6b5a99">How's your horsepower?<br>Team Stallion Marathon</p></div>`,
        replyTo: inbox.to(),
      }).catch(() => {});
    }
    return Response.json({ ok: true, inbox: inbox.to() });
  } catch (err) {
    await reportError({ source: "server", path: "/api/forms", message: `Could not email a ${kind} form: ${err instanceof Error ? err.message : err}` });
    return Response.json({ ok: false, reason: "mail-failed" });
  }
}

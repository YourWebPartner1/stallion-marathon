import { sendMail, teamAddress } from "@/lib/mail";

/**
 * Error monitoring without an outside service. Every problem is written to the
 * server log as one "[ALERT]" line (Vercel → Logs, filter "ALERT"), and, once
 * email is set up, the team gets an email: at most one per problem every 15
 * minutes, so a broken page cannot flood the inbox.
 */
export type Problem = {
  /** Where it happened: "server", "browser", "payments", "webhook", "receipt", "email". */
  source: string;
  message: string;
  /** The page or address involved, e.g. /book or /api/payments/order. */
  path?: string;
  /** Next.js error id, shown to the visitor as a reference. */
  digest?: string;
  /** Anything else useful, kept short. Never card details or keys. */
  extra?: Record<string, string | number | boolean | undefined>;
};

const QUIET_MS = 15 * 60_000;
const lastSent = new Map<string, number>();

const istNow = () => `${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium" })} IST`;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);
const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function reportError(p: Problem) {
  const message = clip(p.message || "Unknown error", 500);
  const line = { at: new Date().toISOString(), source: p.source, path: p.path, digest: p.digest, message, ...p.extra };
  console.error(`[ALERT] ${JSON.stringify(line)}`);

  // Email only when sending is set up; never save alert emails as files.
  if (!process.env.SMTP_PASSWORD?.trim() || !process.env.SMTP_USER?.trim()) return;
  const key = `${p.source}|${p.path ?? ""}|${message.slice(0, 120)}`;
  const now = Date.now();
  if (now - (lastSent.get(key) ?? 0) < QUIET_MS) return;
  lastSent.set(key, now);
  if (lastSent.size > 500) for (const [k, t] of lastSent) if (now - t > QUIET_MS) lastSent.delete(k);

  const rows: [string, string][] = [
    ["When", istNow()],
    ["Where", p.source],
    ["Page", p.path ?? "-"],
    ["Error", message],
    ...(p.digest ? ([["Reference", p.digest]] as [string, string][]) : []),
    ...Object.entries(p.extra ?? {})
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, clip(String(v), 300)] as [string, string]),
  ];
  try {
    await sendMail({
      to: teamAddress(),
      subject: `[Stallion website] ${p.source} error: ${clip(message, 70)}`,
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nSame problem again within 15 minutes will not be emailed. Full details: Vercel → stallion-marathon → Logs, search "ALERT".`,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1e1146"><h2 style="margin:0 0 12px">Website error</h2><table cellpadding="6" style="border-collapse:collapse">${rows
        .map(([k, v]) => `<tr><td style="color:#6b5a99;vertical-align:top">${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`)
        .join("")}</table><p style="color:#6b5a99">The same problem again within 15 minutes will not be emailed. Full details: Vercel → stallion-marathon → Logs, search "ALERT".</p></div>`,
    });
  } catch (err) {
    console.error(`[ALERT] {"source":"email","message":${JSON.stringify(`could not send error alert: ${err instanceof Error ? err.message : err}`)}}`);
  }
}

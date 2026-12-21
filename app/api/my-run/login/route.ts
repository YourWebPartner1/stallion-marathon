import { site } from "@/lib/content";
import { sendMail } from "@/lib/mail";
import { allow, clientIp } from "@/lib/rate-limit";
import { signInLink } from "@/lib/runner-auth";
import { signInEmail } from "@/lib/results";
import { listBookings } from "@/lib/store";

/**
 * Sign-in for My Run: the runner types the email or phone they booked with. A
 * sign-in link goes to the email on each matching paid booking. The answer is
 * the same either way, so nobody can find out who has booked.
 */
export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  if (!allow(`myrun-login:${clientIp(request)}`, 5, 10 * 60_000)) return Response.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  let who = "";
  try {
    who = String(((await request.json()) as { who?: unknown }).who ?? "").trim().toLowerCase().slice(0, 120);
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const digits = who.replace(/\D/g, "").slice(-10);
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(who);
  if (!isEmail && digits.length !== 10) return Response.json({ error: "Please type the email or 10-digit phone number you booked with." }, { status: 400 });

  const emails = new Set<string>();
  for (const b of await listBookings()) {
    if (b.status !== "paid" || !b.email) continue;
    const phone = (b.phone ?? "").replace(/\D/g, "").slice(-10);
    if ((isEmail && b.email.toLowerCase() === who) || (!isEmail && phone === digits)) emails.add(b.email.toLowerCase());
  }
  // A test machine opens on http://localhost: the link points back to it.
  const base = process.env.VERCEL === "1" ? site.url : new URL(request.url).origin;
  for (const e of [...emails].slice(0, 3)) await sendMail(signInEmail(e, signInLink(e, base))).catch(() => {});
  return Response.json({ ok: true });
}

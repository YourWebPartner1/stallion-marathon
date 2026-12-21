import { createHmac, timingSafeEqual } from "node:crypto";
import { site } from "@/lib/content";

/**
 * Sign-in for the runner area (/my-run): no passwords. A runner types the email
 * or phone they booked with; we email a sign-in link (valid 30 minutes) to the
 * booking's email. Opening it sets a cookie for 30 days. Both are signed, so
 * they cannot be made up.
 */
export const RUNNER_COOKIE = "sm_runner";
const LINK_MINUTES = 30;
export const SESSION_DAYS = 30;

const secret = () =>
  process.env.CHECKIN_SECRET?.trim() || process.env.CASHFREE_SECRET_KEY?.trim() || process.env.KV_REST_API_TOKEN?.trim() || "stallion-local-test";
const sign = (kind: string, email: string, exp: string) => createHmac("sha256", secret()).update(`${kind}:${email}:${exp}`).digest("base64url");
const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function signInLink(email: string, base = site.url) {
  const exp = String(Date.now() + LINK_MINUTES * 60_000);
  const e = email.toLowerCase();
  return `${base}/my-run/verify?e=${encodeURIComponent(e)}&x=${exp}&t=${sign("link", e, exp)}`;
}

/** The email a sign-in link is for, if it is genuine and not expired. */
export function checkLink(e: string, x: string, t: string): string | null {
  if (!e || !x || !t || Number(x) < Date.now()) return null;
  return same(t, sign("link", e.toLowerCase(), x)) ? e.toLowerCase() : null;
}

export function newRunnerSession(email: string) {
  const exp = String(Date.now() + SESSION_DAYS * 86400_000);
  const e = Buffer.from(email.toLowerCase()).toString("base64url");
  return `${e}.${exp}.${sign("session", email.toLowerCase(), exp)}`;
}

/** The signed-in runner's email, or null. */
export function runnerFromSession(value: string | undefined): string | null {
  if (!value) return null;
  const [e, exp, sig] = value.split(".");
  if (!e || !exp || !sig || Number(exp) < Date.now()) return null;
  const email = Buffer.from(e, "base64url").toString();
  return same(sig, sign("session", email, exp)) ? email : null;
}

export function runnerFromRequest(request: Request) {
  const raw = request.headers.get("cookie") ?? "";
  const m = raw.match(new RegExp(`(?:^|;\\s*)${RUNNER_COOKIE}=([^;]+)`));
  return runnerFromSession(m ? decodeURIComponent(m[1]) : undefined);
}

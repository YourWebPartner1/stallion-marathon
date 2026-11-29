import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Login for the team's bookings page (/admin).
 *
 *   ADMIN_PASSWORD  the team's password, set in Vercel (and .env.local to test).
 *                   Without it the admin page stays locked for everyone.
 *
 * A correct password gives a cookie holding an expiry time and a signature
 * made from the password, so changing the password signs everyone out.
 */
export const ADMIN_COOKIE = "sm_admin";
export const SESSION_HOURS = 12;

const password = () => process.env.ADMIN_PASSWORD?.trim() ?? "";
export const adminIsSetUp = () => password().length >= 8;

const key = () => createHash("sha256").update(`stallion-admin:${password()}`).digest();
const sign = (exp: string) => createHmac("sha256", key()).update(exp).digest("base64url");

/** Compares a typed password with ADMIN_PASSWORD without leaking timing. */
export function passwordMatches(typed: string) {
  if (!adminIsSetUp()) return false;
  const a = createHash("sha256").update(typed).digest();
  const b = createHash("sha256").update(password()).digest();
  return timingSafeEqual(a, b);
}

/** A new session cookie value, valid for SESSION_HOURS. */
export function newSession() {
  const exp = String(Date.now() + SESSION_HOURS * 3600_000);
  return `${exp}.${sign(exp)}`;
}

/** True when the cookie value is a valid, unexpired session. */
export function isValidSession(value: string | undefined) {
  if (!value || !adminIsSetUp()) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Reads the session cookie from a request's Cookie header (for route handlers). */
export function sessionFromRequest(request: Request) {
  const raw = request.headers.get("cookie") ?? "";
  const m = raw.match(new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}

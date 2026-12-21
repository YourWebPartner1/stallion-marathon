import { createHmac } from "node:crypto";
import { getReferrer, listBookings, saveReferrer, type Referrer } from "@/lib/store";

const secret = () => process.env.CHECKIN_SECRET || process.env.CASHFREE_SECRET_KEY || process.env.KV_REST_API_TOKEN || "stallion-local-test";

/** A runner's invite code: short, the same every time, and not guessable from the email. */
export function codeFor(email: string) {
  const n = BigInt(`0x${createHmac("sha256", secret()).update(`ref:${email.toLowerCase()}`).digest("hex").slice(0, 12)}`);
  return n.toString(36).slice(0, 7).padStart(7, "0");
}

/** The runner's invite page record, made the first time they open My Run. */
export async function referrerFor(email: string, name: string): Promise<Referrer> {
  const code = codeFor(email);
  const have = await getReferrer(code);
  const first = name.trim().split(/\s+/)[0]?.slice(0, 30) || "A runner";
  if (have && have.name === first) return have;
  const r = { code, email: email.toLowerCase(), name: first, at: have?.at ?? new Date().toISOString() };
  await saveReferrer(r);
  return r;
}

/** How many runners have booked and paid through an invite page. */
export async function friendsJoined(code: string) {
  return (await listBookings()).filter((b) => b.status === "paid" && b.referredBy === code).length;
}

import { createHmac, timingSafeEqual } from "node:crypto";
import { site } from "@/lib/content";

/**
 * The "complete your details" link for a quick booking (Maya, 6 December 2026).
 * The link carries a short signature of the order number, so only the person
 * who received it (on the confirmation page or in the email) can fill the
 * details for that booking.
 */
const secret = () =>
  process.env.CHECKIN_SECRET?.trim() || process.env.CASHFREE_SECRET_KEY?.trim() || process.env.KV_REST_API_TOKEN?.trim() || "stallion-local-test";

export const checkinToken = (orderId: string) => createHmac("sha256", secret()).update(`checkin:${orderId}`).digest("base64url").slice(0, 22);

export function validCheckinToken(orderId: string, token: string) {
  const a = Buffer.from(checkinToken(orderId));
  const b = Buffer.from(token ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}

export const checkinUrl = (orderId: string) => `${site.url}/check-in?order=${encodeURIComponent(orderId)}&t=${checkinToken(orderId)}`;

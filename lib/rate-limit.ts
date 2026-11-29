/**
 * A simple per-visitor request limit, kept in memory. On Vercel each server
 * instance keeps its own count, so this slows down bots and accidental loops
 * rather than being an exact quota; it needs no database.
 */
const buckets = new Map<string, number[]>();

/** The visitor's IP address as Vercel reports it. */
export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/**
 * True when this key may make another request: at most `limit` requests in the
 * last `windowMs` milliseconds.
 */
export function allow(key: string, limit: number, windowMs: number) {
  // On for the live site (Vercel). Off on a test machine, where test scripts make many orders in a row,
  // unless RATE_LIMIT=on is set to try the limit itself.
  if (process.env.VERCEL !== "1" && process.env.RATE_LIMIT !== "on") return true;
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  // Keep memory small: drop visitors with no recent requests now and then.
  if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k);
  return true;
}

/** The answer when a visitor is over the limit. */
export function tooMany(seconds: number, message = "Too many attempts. Please wait a minute and try again.") {
  return Response.json({ error: message }, { status: 429, headers: { "Retry-After": String(seconds) } });
}

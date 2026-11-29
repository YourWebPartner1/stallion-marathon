import { CashfreeError, cashfree, cashfreeKeys } from "@/lib/cashfree";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * Health check for an uptime monitor: GET /api/health.
 *
 * 200 when the site works and online payment can reach Cashfree (or is not
 * switched on yet); 503 when Cashfree is switched on but cannot be reached or
 * refuses the keys. The answer only says "ok" or what is wrong: never keys,
 * orders or other details.
 */
export async function GET(request: Request) {
  if (!allow(`health:${clientIp(request)}`, 30, 60_000)) return Response.json({ ok: false, error: "Too many checks." }, { status: 429 });

  let payments: "ok" | "not switched on" | "keys refused" | "cannot reach Cashfree" = "not switched on";
  if (cashfreeKeys()) {
    try {
      // Asking for an order that cannot exist: "not found" proves the keys work and Cashfree answers.
      await cashfree("/orders/SM-HEALTHCHECK-0", { method: "GET" });
      payments = "ok";
    } catch (err) {
      if (err instanceof CashfreeError && err.status === 404) payments = "ok";
      else if (err instanceof CashfreeError && (err.status === 401 || err.status === 403)) payments = "keys refused";
      else payments = "cannot reach Cashfree";
    }
  }
  const email = process.env.SMTP_PASSWORD?.trim() && process.env.SMTP_USER?.trim() ? "set up" : "not set up";
  const ok = payments === "ok" || payments === "not switched on";
  return Response.json(
    { ok, site: "ok", payments, email, mode: cashfreeKeys()?.mode ?? null, time: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

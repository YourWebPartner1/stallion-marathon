import { checkCoupon } from "@/lib/coupon-check";
import { describe } from "@/lib/coupons";
import { site } from "@/lib/content";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * The booking form's Apply button: is this code valid for these packages?
 * Answers with the discount rule so the form can show the new price; the
 * server checks the code again when the payment starts.
 */
export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  // 15 tries per 10 minutes per visitor: plenty for typos, far too slow for guessing codes.
  if (!allow(`coupon:${clientIp(request)}`, 15, 10 * 60_000)) return Response.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const pkgs = (Array.isArray(body.pkgs) ? body.pkgs : []).slice(0, 10).map((p) => String(p).slice(0, 40));
  const result = await checkCoupon(String(body.code ?? ""), pkgs);
  if ("error" in result) return Response.json({ ok: false, error: result.error });
  return Response.json({ ok: true, rule: result.rule, text: `${result.rule.label}: ${describe(result.rule)}` });
}

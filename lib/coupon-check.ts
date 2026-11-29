import { appliesTo, normaliseCode, toRule, unusableReason, type Coupon, type CouponRule } from "@/lib/coupons";
import { priceOf } from "@/lib/packages";
import { couponUses, getCoupon, groupsAvailable } from "@/lib/store";

/**
 * Checks a coupon code for the packages being booked (server only). Either the
 * coupon and its rule, or a message for the runner.
 */
export async function checkCoupon(raw: string, pkgIds: string[]): Promise<{ coupon: Coupon; rule: CouponRule } | { error: string }> {
  const code = normaliseCode(raw);
  if (!code) return { error: "Please enter a code." };
  if (!groupsAvailable()) return { error: "Codes cannot be used just yet." };
  const coupon = await getCoupon(code);
  if (!coupon) return { error: "That code is not valid." };
  const used = (await couponUses([code]))[code] ?? 0;
  const why = unusableReason(coupon, used);
  if (why) return { error: why };
  const rule = toRule(coupon);
  const pkgs = pkgIds.map((id) => priceOf(id)?.pkg).filter((p) => p !== undefined);
  if (!pkgs.some((p) => appliesTo(rule, p))) return { error: "This code does not apply to the package you chose." };
  return { coupon, rule };
}

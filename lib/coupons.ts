import type { Pkg } from "@/lib/packages";

/**
 * Coupon codes, set by the team in /admin/coupons. This file holds the rules
 * only (no storage), so the booking form and the server work out exactly the
 * same discount.
 *
 * A discount comes off each eligible runner's package price; GST (18%) is
 * then charged on the discounted price.
 */
export type Coupon = {
  code: string; // upper case, e.g. EARLYBIRD
  label: string; // shown to runners, e.g. "Early bird"
  type: "percent" | "flat";
  value: number; // 1-90 for percent, rupees for flat (per runner)
  scope: "all" | "virtual" | "official" | "packages";
  packages: string[]; // package ids when scope is "packages"
  startsOn?: string; // YYYY-MM-DD (India time), inclusive
  endsOn?: string; // YYYY-MM-DD (India time), inclusive
  maxUses?: number; // paid bookings allowed, empty = no limit
  active: boolean;
  createdAt: string;
};

/** The part of a coupon the booking form needs to show the discount (no limits or dates). */
export type CouponRule = Pick<Coupon, "code" | "label" | "type" | "value" | "scope" | "packages">;

export const normaliseCode = (s: string) => s.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);

export const toRule = (c: Coupon): CouponRule => ({ code: c.code, label: c.label, type: c.type, value: c.value, scope: c.scope, packages: c.packages });

export function appliesTo(rule: CouponRule, pkg: Pkg) {
  if (rule.scope === "all") return true;
  if (rule.scope === "virtual" || rule.scope === "official") return pkg.chapter === rule.scope;
  return rule.packages.includes(pkg.id);
}

/** Rupees off one runner's package price. */
export function discountFor(rule: CouponRule | null | undefined, pkg: Pkg) {
  if (!rule || !appliesTo(rule, pkg)) return 0;
  const off = rule.type === "percent" ? Math.round((pkg.price * Math.min(Math.max(rule.value, 0), 90)) / 100) : Math.round(rule.value);
  return Math.max(0, Math.min(off, pkg.price - 1)); // never free, never negative
}

/** A short description, e.g. "20% off Race Day" or "₹200 off each runner". */
export function describe(rule: CouponRule) {
  const amount = rule.type === "percent" ? `${rule.value}% off` : `₹${rule.value.toLocaleString("en-IN")} off`;
  const where = rule.scope === "all" ? "" : rule.scope === "virtual" ? " the Virtual Run" : rule.scope === "official" ? " Race Day" : " selected packages";
  return `${amount}${where}${rule.type === "flat" ? " (per runner)" : ""}`;
}

/** Today's date in India, YYYY-MM-DD. */
export const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Why a coupon cannot be used right now, or "" when it can. `used` = paid bookings so far. */
export function unusableReason(c: Coupon, used: number) {
  if (!c.active) return "This code is not active.";
  const today = todayIST();
  if (c.startsOn && today < c.startsOn) return "This code is not valid yet.";
  if (c.endsOn && today > c.endsOn) return "This code has expired.";
  if (c.maxUses && used >= c.maxUses) return "This code has been fully used.";
  return "";
}

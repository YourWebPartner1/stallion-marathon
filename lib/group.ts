import { discountFor, type CouponRule } from "@/lib/coupons";
import { ADD_ON_PRICE, extraCount, hasPin } from "@/lib/package-logic";
import { GST, priceOf, type Pkg } from "@/lib/packages";

/**
 * Group booking: one person books and pays for several runners at once.
 * Shared by the booking form (browser) and the payment code (server), so both
 * work out the same prices.
 */
export const MAX_RUNNERS = 10;
export const GENDERS = ["Female", "Male", "Other"];
export const ADULT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
export const KID_SIZES = ["Kids S", "Kids M", "Kids L"];

/** An extra runner, as typed on the form. Phone, email, city and emergency contact come from the first runner. */
export type ExtraRunner = { pkg: string; name: string; dob: string; gender: string; tshirt: string; address: string };

/** One runner in a group, with their own package and price. */
export type GroupRunner = {
  pkg: Pkg;
  name: string;
  guardian?: string;
  born?: string;
  tshirt?: string;
  address?: string;
  price: number;
  /** Coupon discount on this runner's package price (0 when none). */
  discount: number;
  /** Bib number, once paid (Race Day only). */
  bib?: number;
  distance?: string;
  /** Tracker fields (see lib/package-logic.ts) and the add-on price paid (₹, before GST). */
  shorts?: string;
  pickup?: string;
  health?: string;
  workshops?: string[];
  addOn?: number;
  attend?: string;
  gst: number;
  total: number;
};

/**
 * Price, coupon discount, GST and total for each runner and for the whole
 * booking. The discount comes off each eligible runner's price; GST is 18% of
 * what remains, rounded per runner (as for single bookings).
 */
export function groupPrice(pkgIds: string[], coupon?: CouponRule | null, addOns?: (number | boolean | undefined)[], locked?: (number | undefined)[]) {
  const pkgs = pkgIds.map((id) => priceOf(id)?.pkg);
  if (pkgs.some((p) => !p)) return null;
  // `locked`: each runner's price when the order was made, so a price changed later never breaks that payment.
  const lines = (pkgs as Pkg[]).map((current, i) => {
    const pkg = locked?.[i] != null ? { ...current, price: locked[i]! } : current;
    const discount = discountFor(coupon, pkg);
    const net = pkg.price - discount;
    // Extra workshops (Race Day, ₹200 each): their own price, not touched by coupons, with GST like everything else.
    const addOn = extraCount(pkg, addOns?.[i]) * ADD_ON_PRICE;
    const gst = Math.round((net + addOn) * GST);
    return { pkg, price: pkg.price, discount, net, addOn, gst, total: net + addOn + gst };
  });
  return {
    lines,
    price: lines.reduce((s, l) => s + l.price, 0),
    discount: lines.reduce((s, l) => s + l.discount, 0),
    net: lines.reduce((s, l) => s + l.net, 0),
    addOns: lines.reduce((s, l) => s + l.addOn, 0),
    gst: lines.reduce((s, l) => s + l.gst, 0),
    total: lines.reduce((s, l) => s + l.total, 0),
  };
}

/**
 * Checks one extra runner against their package. Returns what is wrong, or "" when fine.
 * `fallbackAddress`: runner 1's address, used when this runner's package delivers and they leave theirs empty.
 */
export function extraProblem(r: ExtraRunner, chapter: Pkg["chapter"], fallbackAddress = "") {
  const p = priceOf(r.pkg)?.pkg;
  if (!p) return "the package";
  if (p.chapter !== chapter) return "the package (it must be in the same chapter as runner 1)";
  if (r.name.trim().length < 2) return "the full name";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.dob)) return "the date of birth";
  if (!GENDERS.includes(r.gender)) return "the gender";
  if (p.tshirt && !(p.kid ? KID_SIZES : ADULT_SIZES).includes(r.tshirt)) return "the T-shirt size";
  if (p.address && r.address.trim().length < 5 && fallbackAddress.trim().length < 5) return "the delivery address";
  if (p.address && r.address.trim().length >= 5 && !hasPin(r.address)) return "the 6-digit PIN code in the delivery address";
  return "";
}

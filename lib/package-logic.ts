import { officialDistancePrices } from "@/lib/content";
import type { Pkg } from "@/lib/packages";

/**
 * What each package asks for and includes, from Maya's booking tracker
 * (sheets "Package Logic", "Form Fields", "Workshops" and "Settings",
 * 28 November 2026, used as written). Shared by the booking form and the server.
 */

/**
 * Price of each extra workshop (₹, before GST). Maya, 21 December 2026: Race Day
 * packages include their free workshop(s); each one more costs ₹200 + GST.
 */
export const ADD_ON_PRICE = 200;

/** How a Virtual Run runner joins their workshop (Maya, 21 December 2026). */
export const attendOptions = ["Online", "In person, Hyderabad"];

/** The workshops runners pick from: the new list (Maya, 24 December 2026), without the ones an NGO runs. */
export const pickableWorkshops = [
  "How to Run",
  "How to Golf",
  "Diet for a Working Day",
  "Heart Health",
  "Why Regular Health Checkups Are Important",
  "Introduction to Python",
  "Beating Short Attention Span",
  "Cognitive Intelligence",
  "Psychological Wellbeing",
  "How to Pitch and Sell",
  "Personal Hygiene",
  "How to Meditate",
  "Self-Defence",
  "How to Make Your LinkedIn Profile",
  "How to Communicate Effectively",
  "Physical Wellbeing",
];
/** Seats per workshop. Maya (28 Nov 2026): the same for every workshop, 30 to 100 people, so the picker closes a workshop at 100. */
export const WORKSHOP_CAPACITY = 100;

/** Race Day distances a Signature runner chooses from ("Race distance: All, required" in the tracker; Maya, 21 Dec 2026: up to 50 km). */
export const raceDistances = officialDistancePrices.map((d) => d.distance);

/** True when an address has a 6-digit Indian PIN code (the tracker's "Shipping address and pin code"). */
export const hasPin = (s: string) => /(^|\D)[1-9]\d{5}(\D|$)/.test(s);
export const pinOf = (s: string) => s.match(/(?:^|\D)([1-9]\d{5})(?:\D|$)/)?.[1] ?? "";

export type PackageNeeds = {
  /** Free workshops chosen on the form: 0, 1 or 2; "all" = every workshop, no picker (Mustang). */
  picks: 0 | 1 | 2 | "all";
  /** Race Day: may add extra workshops at ADD_ON_PRICE each. */
  addOn: boolean;
  /** Virtual Run: chooses to join the workshop online or in person. */
  attend: boolean;
  shorts: boolean;
  pickup: boolean;
  health: boolean;
  /** Black Stallion VIP: an application and a call-back, not instant payment. */
  application: boolean;
  /** Signature packages (any distance): the runner chooses their race distance. */
  distance: boolean;
};

export function needs(pkg: Pkg): PackageNeeds {
  const base: PackageNeeds = { picks: 0, addOn: false, attend: false, shorts: false, pickup: false, health: false, application: false, distance: false };
  // Maya (28 Nov 2026): every Virtual Run package includes one complimentary workshop, chosen while booking.
  if (pkg.id === "test-1") return base; // the ₹1 payment test asks for nothing extra
  // Maya (21 Dec 2026): Virtual runners may join their workshop online or in person.
  if (pkg.chapter === "virtual") return { ...base, picks: 1, attend: true };
  // Race Day: the free workshop(s) below, and more at ADD_ON_PRICE each (Basic has none free).
  if (pkg.id.startsWith("basic-")) return { ...base, addOn: true };
  if (pkg.id.startsWith("standard-") || pkg.id.startsWith("premium-")) return { ...base, picks: 1, addOn: true };
  if (pkg.id === "clydesdale") return { ...base, picks: 2, addOn: true, pickup: true, health: true, distance: true };
  if (pkg.id === "mustang") return { ...base, picks: "all", shorts: true, pickup: true, health: true, distance: true };
  if (pkg.id === "black-stallion-vip") return { ...base, pickup: true, health: true, application: true, distance: true };
  return base; // Stud
}

/** The most extra workshops a runner can buy: every workshop they do not already get free. */
export function maxExtras(pkg: Pkg) {
  const n = needs(pkg);
  return n.addOn && n.picks !== "all" ? pickableWorkshops.length - n.picks : 0;
}

/** Extra workshops bought, from a number (or `true`, as older bookings saved one Basic add-on), kept within what the package allows. */
export function extraCount(pkg: Pkg, v: unknown) {
  const n = v === true || v === "true" ? 1 : Math.floor(Number(v) || 0);
  return Math.max(0, Math.min(maxExtras(pkg), n));
}

/** How many workshops a runner must pick: the free ones plus the extra ones bought. */
export function picksRequired(pkg: Pkg, addOn: unknown) {
  const n = needs(pkg);
  if (n.picks === "all") return 0;
  return n.picks + extraCount(pkg, addOn);
}

/** The details a runner gives beyond the basic form, saved with the booking. addOn: how many extra workshops were bought. */
export type RunnerExtras = { distance?: string; shorts?: string; pickup?: string; health?: string; workshops?: string[]; addOn?: number; attend?: string };

/** Only the extra details a runner's package uses (shorts only for Mustang, and so on). */
export function relevantExtras(pkg: Pkg, x: RunnerExtras): RunnerExtras {
  const n = needs(pkg);
  const addOn = extraCount(pkg, x.addOn);
  return {
    distance: n.distance ? x.distance : undefined,
    shorts: n.shorts ? x.shorts : undefined,
    pickup: n.pickup ? x.pickup : undefined,
    health: n.health ? x.health : undefined,
    workshops: picksRequired(pkg, addOn) > 0 ? x.workshops : undefined,
    addOn: addOn || undefined,
    attend: n.attend ? x.attend : undefined,
  };
}

/** Checks a runner's extra details against their package. Returns what is missing, or "". */
export function extrasProblem(pkg: Pkg, x: RunnerExtras, sizes: string[]) {
  const n = needs(pkg);
  if (n.distance && !raceDistances.includes(x.distance ?? "")) return "the race distance";
  if (n.shorts && !sizes.includes(x.shorts ?? "")) return "the shorts size";
  if (n.pickup && (x.pickup ?? "").trim().length < 5) return "the pick-up and drop location";
  if (n.health && (x.health ?? "").trim().length < 5) return "the health-check slot or home-visit details";
  if (n.attend && !attendOptions.includes(x.attend ?? "")) return "online or in person for your workshop";
  const want = picksRequired(pkg, x.addOn);
  const picked = [...new Set(x.workshops ?? [])].filter((w) => pickableWorkshops.includes(w));
  if (picked.length !== want) return want === 1 ? "your workshop choice" : `your ${want} workshop choices`;
  return "";
}

/** One runner's tracker fields from the request, trimmed and limited; only the ones their package uses are kept later. */
export function readRunnerExtras(o: Record<string, unknown>): RunnerExtras {
  const t = (k: string, n: number) => String(o?.[k] ?? "").trim().slice(0, n);
  const workshops = (Array.isArray(o?.workshops) ? o.workshops : []).map((w) => String(w)).filter((w) => pickableWorkshops.includes(w)).slice(0, pickableWorkshops.length);
  return {
    distance: t("distance", 10) || undefined,
    shorts: t("shorts", 10) || undefined,
    pickup: t("pickup", 300) || undefined,
    health: t("health", 300) || undefined,
    workshops: workshops.length ? [...new Set(workshops)] : undefined,
    addOn: (o?.addOn === true || o?.addOn === "true" ? 1 : Math.max(0, Math.floor(Number(o?.addOn) || 0))) || undefined,
    attend: attendOptions.includes(String(o?.attend ?? "")) ? String(o?.attend) : undefined,
  };
}

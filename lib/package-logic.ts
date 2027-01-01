import { bookableTitles, NOT_OPEN, publicWorkshops } from "@/lib/book-slots";
import { officialDistancePrices, workshops } from "@/lib/content";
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

/** The workshops runners pick from: the whole list on the Workshops page (Maya, 25 December 2026: "show that list while booking"). */
export const pickableWorkshops = workshops.map((w) => w.title);
/**
 * Workshops whose title changed. Maya, 31 December 2026: Meditation is shown once, not also as "How to
 * Meditate". Bookings keep the title they were saved with; it counts as the new one.
 */
const RENAMED: Record<string, string> = { "How to Meditate": "Meditation" };
export const currentWorkshop = (title: string) => RENAMED[title] ?? title;
/** Runners in one session of a workshop (Maya, 1 January 2027: "Max 100 per session"). */
export const WORKSHOP_CAPACITY = 100;
/** Sessions for runners, 15 to 21 March (7 days): butterflies twice a day, birds once. The others count as one session. */
const SESSIONS: Record<string, number> = { "Butterflies and Us": 14, "Birds with Merlin": 7 };
/** Runners a workshop takes over all its sessions; the picker closes it then. The team gives each runner a session. */
export const workshopCapacity = (title: string) => WORKSHOP_CAPACITY * (SESSIONS[title] ?? 1);

/** Race Day distances a Signature runner chooses from ("Race distance: All, required" in the tracker; Maya, 21 Dec 2026: up to 50 km). */
export const raceDistances = officialDistancePrices.map((d) => d.distance);

/** True when an address has a 6-digit Indian PIN code (the tracker's "Shipping address and pin code"). */
export const hasPin = (s: string) => /(^|\D)[1-9]\d{5}(\D|$)/.test(s);
export const pinOf = (s: string) => s.match(/(?:^|\D)([1-9]\d{5})(?:\D|$)/)?.[1] ?? "";

export type PackageNeeds = {
  /** Free workshops chosen on the form: 0, 1 or 2; "all" = every workshop, no picker (Mustang and Black Stallion VIP). */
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
  // Maya, 31 December 2026: "All workshops are in mustang and black stallion".
  if (pkg.id === "black-stallion-vip") return { ...base, picks: "all", pickup: true, health: true, application: true, distance: true };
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

/**
 * Public workshops whose time is not known yet (lib/book-slots.ts), held for runners too (31 December
 * 2026): shown, but not chosen in a new booking, free or paid. `kept`: what a booking already has is never taken away. `want`: a
 * runner who already paid for nearly every workshop can still choose them all.
 */
export function heldWorkshops(kept: string[] = [], want = 0) {
  const mine = kept.map(currentWorkshop);
  const held = publicWorkshops.list.filter((w) => !bookableTitles().includes(w) && !mine.includes(w));
  return want > pickableWorkshops.length - held.length ? [] : held;
}

/** Why these choices cannot be booked now, or "". */
export function heldProblem(picks: string[] = [], kept: string[] = [], want = 0) {
  const held = heldWorkshops(kept, want);
  const w = picks.map(currentWorkshop).find((x) => held.includes(x));
  return w ? `${w}: ${NOT_OPEN.toLowerCase()}. Please choose another workshop, or choose later at web check-in.` : "";
}

/** For a new booking: a held workshop, or more extra workshops than are open now. */
export function newPicksProblem(pkg: Pkg, x: RunnerExtras) {
  if (needs(pkg).picks === "all") return "";
  const open = pickableWorkshops.length - heldWorkshops().length;
  return heldProblem(x.workshops) || (picksRequired(pkg, x.addOn) > open ? `Only ${open} workshops are open for booking now. Please add fewer.` : "");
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
    // Never more than the free ones plus the extra ones paid for.
    workshops: picksRequired(pkg, addOn) > 0 ? x.workshops?.slice(0, picksRequired(pkg, addOn)) : undefined,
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
  const workshops = (Array.isArray(o?.workshops) ? o.workshops : []).map((w) => currentWorkshop(String(w))).filter((w) => pickableWorkshops.includes(w)).slice(0, pickableWorkshops.length);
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

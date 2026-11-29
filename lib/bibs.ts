import type { Pkg } from "@/lib/packages";

/**
 * Bib numbers, from Maya's booking tracker (sheet "Bib Ranges", 28 November
 * 2026). Each Race Day package has its own range; a paid booking gets the next
 * free number in its range. Virtual Run packages have no bib.
 */
export const bibRanges: Record<string, { start: number; end: number }> = {
  "Black Stallion VIP": { start: 1, end: 50 },
  Mustang: { start: 51, end: 150 },
  Clydesdale: { start: 151, end: 400 },
  Premium: { start: 401, end: 700 },
  Standard: { start: 701, end: 1200 },
  Basic: { start: 1201, end: 2200 },
  Stud: { start: 3001, end: 3300 },
};

/** The package name as the tracker writes it: Basic, Standard, Premium, Stud, Clydesdale, Mustang, Black Stallion VIP, or the Virtual Run name (Trot, Canter …). */
export function trackerPackage(pkg: Pkg) {
  if (pkg.chapter === "virtual") return pkg.name;
  if (pkg.id.startsWith("basic-")) return "Basic";
  if (pkg.id.startsWith("standard-")) return "Standard";
  if (pkg.id.startsWith("premium-")) return "Premium";
  if (pkg.id.startsWith("stud-")) return "Stud";
  if (pkg.id === "clydesdale") return "Clydesdale";
  if (pkg.id === "mustang") return "Mustang";
  if (pkg.id === "black-stallion-vip") return "Black Stallion VIP";
  return pkg.name;
}

/** The bib range for a package, or null for the Virtual Run. */
export function bibRangeFor(pkg: Pkg) {
  return pkg.chapter === "official" ? (bibRanges[trackerPackage(pkg)] ?? null) : null;
}

/** The race distance for the tracker, e.g. "10 km". Signature packages run any category, chosen later. */
export function raceDistance(pkg: Pkg) {
  const km = pkg.id.match(/-(\d+)$/)?.[1];
  return km ? `${km} km` : pkg.chapter === "virtual" ? pkg.detail : "";
}

import { officialDistancePrices, signaturePackages, studPackages, tiers } from "@/lib/content";

/** Every bookable package, with a stable id so other pages can link straight to it (/book/details?pkg=id#booking). */
export type Pkg = { id: string; chapter: "virtual" | "official"; group: string; name: string; detail: string; price: number; address: boolean; tshirt: boolean; kid?: boolean; hidden?: boolean };

/**
 * A ₹1 package for testing real payments end to end (payment, emails, receipt).
 * It exists only while NEXT_PUBLIC_TEST_PACKAGE=on in Vercel, and even then it is
 * not listed: only the link /book/details?pkg=test-1 selects it. Switch it off after testing.
 */
export const TEST_PACKAGE_ON = process.env.NEXT_PUBLIC_TEST_PACKAGE === "on";
const testPackage: Pkg = {
  id: "test-1",
  chapter: "virtual",
  group: "Payment test",
  name: "Payment test",
  detail: "Staff payment test, not a race entry",
  price: 1,
  address: false,
  tshirt: false,
  hidden: true,
};

export const GST = 0.18;

export const packages: Pkg[] = [
  ...tiers.map((t) => ({
    id: `v-${t.km}`,
    chapter: "virtual" as const,
    group: "Virtual Run",
    name: t.name,
    detail: t.distance,
    price: t.price,
    address: true, // medal and goodie bag are shipped home
    tshirt: false,
  })),
  ...studPackages.map((p) => ({
    id: `stud-${p.km}`,
    chapter: "official" as const,
    group: "Stud, kids under 12",
    name: `Stud ${p.distance}`,
    detail: "Fun run for children under 12",
    price: p.price,
    address: false,
    tshirt: true,
    kid: true,
  })),
  ...(["basic", "standard", "premium"] as const).flatMap((tier) =>
    officialDistancePrices.flatMap((d) => (d[tier] === null ? [] : [{ ...d, price: d[tier] as number }])).map((d) => ({
      id: `${tier}-${d.km}`,
      chapter: "official" as const,
      group: `${tier[0].toUpperCase()}${tier.slice(1)}`,
      name: `${d.distance}${d.title ? ` ${d.title}` : ""} ${tier[0].toUpperCase()}${tier.slice(1)}`,
      detail: tier === "basic" ? "Fun run, untimed" : "Timed, with finisher medal",
      price: d.price,
      address: tier === "premium", // premium includes BIB delivery at home
      tshirt: true,
    })),
  ),
  ...signaturePackages.map((p) => ({
    id: p.id,
    chapter: "official" as const,
    group: "Signature",
    name: p.name,
    detail: p.badge,
    price: p.price,
    address: true,
    tshirt: true,
  })),
  ...(TEST_PACKAGE_ON ? [testPackage] : []),
];

/** Price, GST and total in rupees for a package id, worked out the same way on the page and the server. */
export function priceOf(id: string) {
  const pkg = packages.find((p) => p.id === id);
  if (!pkg) return null;
  const gst = Math.round(pkg.price * GST);
  return { pkg, gst, total: pkg.price + gst };
}

/** The package name with its kilometres, for the team (Maya, 2 January 2027): "Trot · 5 km". Race names already carry theirs. */
export function nameWithKm(pkg: Pkg): string {
  const km = pkg.chapter === "virtual" ? pkg.id.match(/^v-(\d+)$/)?.[1] : undefined;
  return km ? `${pkg.name} · ${km === "50" ? "50 km (2 × 25 km)" : `${km} km`}` : pkg.name;
}

/**
 * Booking links (developer guide 4.2): /book/details?run=virtual&distance=10,
 * /book/details?run=race&distance=10&package=premium, /book/details?run=kids&distance=2, or the
 * older /book/details?pkg=v-10. Returns the package id the address names, or "".
 */
export function pkgFromQuery(q: URLSearchParams): string {
  const direct = q.get("pkg") ?? "";
  if (direct) return direct;
  const run = (q.get("run") ?? "").toLowerCase();
  const km = parseInt(q.get("distance") ?? "", 10);
  const tier = (q.get("package") ?? "").toLowerCase();
  if (signaturePackages.some((p) => p.id === tier)) return tier;
  if (!km) return "";
  if (run === "virtual") return `v-${km}`;
  if (run === "kids" || run === "stud") return `stud-${km}`;
  if ((run === "race" || run === "race-day" || run === "official") && ["basic", "standard", "premium"].includes(tier)) return `${tier}-${km}`;
  return "";
}

/** Which run the address names, even without a distance (opens that chapter). */
export function runFromQuery(q: URLSearchParams): "" | "virtual" | "official" {
  const run = (q.get("run") ?? "").toLowerCase();
  if (run === "virtual") return "virtual";
  if (["race", "race-day", "official", "kids", "stud", "vip"].includes(run)) return "official";
  return "";
}

/** The address for a chosen package, so a refresh or a shared link keeps the choice. */
export function queryForPkg(p: Pkg): string {
  const km = p.id.split("-")[1];
  if (p.id.startsWith("v-")) return `run=virtual&distance=${km}`;
  if (p.kid) return `run=kids&distance=${km}`;
  const tier = p.id.split("-")[0];
  if (["basic", "standard", "premium"].includes(tier)) return `run=race&distance=${km}&package=${tier}`;
  return `pkg=${p.id}`;
}

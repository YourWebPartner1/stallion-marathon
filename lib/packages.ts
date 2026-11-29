import { officialDistancePrices, signaturePackages, studPackages, tiers } from "@/lib/content";

/** Every bookable package, with a stable id so other pages can link straight to it (/book?pkg=id#booking). */
export type Pkg = { id: string; chapter: "virtual" | "official"; group: string; name: string; detail: string; price: number; address: boolean; tshirt: boolean; kid?: boolean; hidden?: boolean };

/**
 * A ₹1 package for testing real payments end to end (payment, emails, receipt).
 * It exists only while NEXT_PUBLIC_TEST_PACKAGE=on in Vercel, and even then it is
 * not listed: only the link /book?pkg=test-1 selects it. Switch it off after testing.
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
    officialDistancePrices.map((d) => ({
      id: `${tier}-${d.km}`,
      chapter: "official" as const,
      group: `${tier[0].toUpperCase()}${tier.slice(1)}`,
      name: `${d.distance} ${tier[0].toUpperCase()}${tier.slice(1)}`,
      detail: tier === "basic" ? "Fun run, untimed" : "Timed, with finisher medal",
      price: d[tier],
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

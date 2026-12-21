import { everyRunnerGets, officialDistancePrices, officialTierInclusions, signaturePackages, studInclusions, studPackages, tiers } from "@/lib/content";

/**
 * The package cards (Maya's change document, 20 December 2026): every card shows the
 * same things in the same order, so packages can be compared at a glance. The lists come
 * from lib/content.ts; only the order is decided here.
 */
export type CardOption = { id: string; label: string; price: number };
export type CardItem = { text: string; included: boolean };
export type PackageCard = {
  key: string;
  name: string;
  run: "virtual" | "race";
  /** One plain line on who it suits. */
  line: string;
  options: CardOption[];
  items: CardItem[];
  badge?: string;
  /** Group name used for "places left" (lib/content.ts, placeLimits). */
  places?: string;
  /** Black Stallion VIP: an application, not an instant booking. */
  apply?: boolean;
};

export const runLine = {
  virtual: "Virtual Run · 1–7 February 2027",
  race: "Race Day · 14 March 2027",
} as const;
export const runPlace = { virtual: "Anywhere in India", race: "Gachibowli Stadium, Hyderabad" } as const;

/** The order used on every card, top to bottom. */
const ORDER: RegExp[] = [
  /^(timed|fun run|any race|separate start)/i,
  /certificate/i,
  /medal/i,
  /goodie/i,
  /shirt/i,
  /^bib ticket/i,
  /breakfast/i,
  /refreshments/i,
  /workshop/i,
  /health|blood|tests/i,
  /bib deliver/i,
  /pick-up/i,
  /photos/i,
];
const rank = (t: string) => {
  const i = ORDER.findIndex((r) => r.test(t));
  return i === -1 ? ORDER.length : i;
};
const sorted = (items: CardItem[]) =>
  items
    .map((x, i) => ({ x, i }))
    .sort((a, b) => rank(a.x.text) - rank(b.x.text) || a.i - b.i)
    .map((o) => o.x);

/** "Run type: Timed" reads better as "Timed run"; the rest keep the wording in the package table. */
const word = (label: string, v: string | boolean) => {
  if (typeof v !== "string") return label === "BIB delivery at home" ? "BIB delivered to your home" : label;
  if (label === "Run type") return v === "Timed" ? "Timed run" : v;
  if (label === "Health check") return /^general/i.test(v) ? v : `Health check: ${v}`;
  return v;
};

const tierCard = (tier: "basic" | "standard" | "premium", name: string, line: string, badge?: string): PackageCard => ({
  key: tier,
  name,
  run: "race",
  line,
  badge,
  places: name,
  options: officialDistancePrices.flatMap((d) => (d[tier] === null ? [] : [{ id: `${tier}-${d.km}`, label: d.title ? `${d.distance} Ultra` : d.distance, price: d[tier] as number }])),
  items: sorted(officialTierInclusions.map((r) => ({ text: word(r.label, r[tier]), included: r[tier] !== false }))),
});

const signatureCard = (id: string, line: string, extra: Partial<PackageCard> = {}): PackageCard => {
  const p = signaturePackages.find((x) => x.id === id)!;
  return {
    key: id,
    name: p.name,
    run: "race",
    line,
    places: p.name,
    options: [{ id, label: "Any distance", price: p.price }],
    items: sorted(p.groups.flatMap((g) => g.items).map((text) => ({ text, included: true }))),
    ...extra,
  };
};

export const packageCards: PackageCard[] = [
  {
    key: "virtual",
    name: "Virtual Run",
    run: "virtual",
    line: "Run your distance anywhere, on any day of that week.",
    options: tiers.map((t) => ({ id: `v-${t.km}`, label: t.km === 50 ? "50 km · 2 days" : t.distance, price: t.price })),
    items: sorted(everyRunnerGets.map((text) => ({ text, included: true }))),
  },
  tierCard("basic", "Basic", "A fun run with the crowd. No timing."),
  tierCard("standard", "Standard", "A timed run, with a medal to keep."),
  tierCard("premium", "Premium", "Everything in Standard, and more.", "Best value"),
  {
    key: "kids",
    name: "Kids run",
    run: "race",
    line: "The Stud fun run, for children under 12.",
    places: "Stud",
    options: studPackages.map((p) => ({ id: `stud-${p.km}`, label: p.distance, price: p.price })),
    items: sorted(studInclusions.map((r) => ({ text: typeof r.value === "string" ? r.value : r.label, included: r.value !== false }))),
  },
  signatureCard("clydesdale", "Pick-up, photos and a 127-test health check."),
  signatureCard("mustang", "Your own separate start, and every workshop."),
  signatureCard("black-stallion-vip", "The private lounge and a personal assistant.", { apply: true, badge: "20–30 places" }),
];

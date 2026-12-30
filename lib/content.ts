/**
 * All site copy and event data, taken from the "Stallion Marathon Website
 * Content Master Document" (6 November 2026).
 *
 * The document marks unconfirmed facts in [square brackets]. Those are kept as
 * `null` here: the site either hides them or shows "To be announced". Fill
 * them in as they are confirmed. Open items from the document:
 *  - Official race: distances, prices, early-bird prices, inclusions, premium
 *    ticket details, start time, written venue approval.
 *  - Virtual run: prize details. (Proof of run, winners, Two-Day days and
 *    delivery are set in virtualRules, 28 November 2026.)
 *  - Workshops: dates, venue, speakers, seat booking.
 *  - Brand and legal: dedicated email, partner NGOs, final legal wording.
 */

import siteSettings from "@/lib/site-settings.json";

/** Prices the team changed on /admin/settings, copied in at build time (scripts/pull-settings.mjs). Package id → rupees before GST. */
const savedPrices = (siteSettings.prices ?? {}) as Record<string, number>;
function priced<T extends { price: number }>(list: T[], id: (x: T) => string) {
  for (const x of list) x.price = savedPrices[id(x)] ?? x.price;
}

export const TBA = "To be announced";
/** Maya, 25 December 2026: the race start time is shared one week before the race. */
export const raceTime = "Shared one week before the race";

export const site = {
  name: "Stallion Marathon",
  fullName: "Stallion Marathon, Chapter I",
  tagline: "How's your horsepower?",
  pitch: "Run your distance, your way, then take the start line behind a stallion.",
  organiser: "Stallion Marathon Organising Team",
  // The company that takes payments (redesign brief, 25 November 2026).
  legalName: "Lemerian Workin Pvt. Ltd.",
  phone: "9866631658",
  phoneDisplay: "+91 98666 31658",
  // WhatsApp messages come to the same number as calls (Maya, 30 December 2026: the café's number is taken out).
  whatsapp: "9866631658",
  whatsappDisplay: "+91 98666 31658",
  email: "support@stallionmarathon.com" as string | null,
  // Item #14 (28 November 2026): when the team answers calls and messages.
  officeHours: "8:00 AM to 11:30 PM",
  officeAddress: "1st Floor, Emperado Building, Road No. 12, opposite Mahesh Bank, Amudi Nagar, Bhola Nagar, Banjara Hills, Hyderabad, Telangana",
  // The live address, used for search engines and share links (connected 28 November 2026).
  // NEXT_PUBLIC_SITE_URL can override it, for example on a test copy.
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://stallionmarathon.com").replace(/\/$/, ""),
};

/**
 * Social media profiles for the footer icons (change brief, 30 November 2026).
 * Empty until Maya sends the real links; the icons appear once one is added,
 * e.g. { label: "Instagram", short: "IG", href: "https://instagram.com/..." }.
 */
export const social: { label: string; short: string; href: string }[] = [];

/** Every public page, for the sitemap. */
export const pages = [
  "/",
  "/virtual-run",
  "/official-run",
  "/workshops",
  "/schools",
  "/volunteer",
  "/about",
  "/categories",
  "/prizes",
  "/ngos",
  "/book",
  "/book/workshops",
  "/book/virtual-run",
  "/book/marathon",
  "/book/adoption-drive",
  "/sponsorship",
  "/faq",
  "/contact",
  "/terms",
  "/waiver",
  "/refund-policy",
  "/privacy",
] as const;

/**
 * Optional cover artwork for the homepage hero, shown in front of the lower half
 * of the title. Put the file in /public and fill this in, e.g.
 * { src: "/hero-stallion.png", alt: "Gilded stallion", width: 1600, height: 1400 }.
 * A transparent PNG or WebP works best.
 */
// Using the SM crest until commissioned artwork arrives. Set to null for a text-only hero.
export const heroArt = {
  src: "/hero/stallion-chapter-one.webp",
  alt: "Cream and gold stallion wearing a finisher's medal, its mane flowing into runners passing Charminar, an equestrian leading the field on a stadium track, marigolds, running shoes and a stopwatch",
  width: 1233,
  height: 1276,
} as { src: string; alt: string; width: number; height: number } | null;

export const booking = {
  // Set these once the links exist. Until then booking buttons fall back to the phone number.
  websiteUrl: null as string | null,
  bookMyShowUrl: null as string | null,
};

/**
 * Where people can book, in words. BookMyShow is mentioned only once its link is
 * set above (Maya, 5 December 2026: mentions without a link confused people).
 */
export const hasBookMyShow = Boolean(booking.bookMyShowUrl);
export const bookWhere = hasBookMyShow ? "on this website or on BookMyShow" : "on this website";
export const bookingChannelsText = hasBookMyShow ? "Official website and BookMyShow" : "Official website";

/**
 * Item #30 (28 November 2026): volunteer roles and when they are needed.
 * Race-day reporting time is confirmed once the flag-off time is set.
 */
export const volunteerRoles = [
  { label: "Route marshal", value: "Guide runners along the course and keep the route clear and safe.", note: "Race day, 14 March 2027" },
  { label: "Water station", value: "Hand out water and refreshments, and keep the station tidy.", note: "Race day, 14 March 2027" },
  { label: "Start and finish", value: "Help runners into their start waves, cheer them home and hand out finisher medals.", note: "Race day, 14 March 2027" },
  { label: "Baggage and help desk", value: "Look after runners' bags and answer questions at the help desk.", note: "Race day, 14 March 2027" },
  { label: "First-aid support", value: "Assist the medical team at aid points. Medical and first-aid training preferred.", note: "Race day, 14 March 2027" },
  { label: "Kids' run helper", value: "Look after the Stud runners (under 12) and their parents at the start and finish.", note: "Race day, 14 March 2027" },
  { label: "BIB and kit desk", value: "Hand out BIBs and race kits to runners before the race.", note: "In the days before race day" },
  { label: "Workshops and schools", value: "Support workshop sessions and school visits with the Stallion team and partner NGOs.", note: "February to March 2027, weekends" },
  { label: "Packing and dispatch", value: "Pack Virtual Run medals and goodie bags for delivery across India.", note: "February to March 2027" },
];

/** Volunteer perks, word for word from Maya's change brief (30 November 2026). */
export const volunteerBenefits = [
  "Official volunteer T-shirt and cap",
  "Certificate of volunteering (useful for college and CV)",
  "Meals and refreshments on event day",
  "Networking with partners, NGO teams and race organisers",
  "Meet-and-greet and photos with the lead stallion and equestrian",
  "Exclusive volunteer medal or badge",
  "Free entry to the virtual run",
  "Priority or discounted entry to the next edition",
  "Volunteer appreciation evening with partners",
  "Shout-out on our social media posts",
  "Behind-the-scenes training and event-management experience",
];

export const volunteerShifts =
  "Race-day shifts run from early morning (about 3:30 am) to late morning (about 11 am); the exact reporting time is sent once the flag-off time is set. Shifts before race day are 3 to 4 hours, mostly on weekends.";

/** The hero's "runners booked" line appears once this many runners have paid (change brief: "when numbers grow"). */
export const bookingCountShowsFrom = 200;

/**
 * What we give back. Maya (30 November 2026): say a portion of profits goes to
 * NGOs, but never show how much.
 */
/**
 * Maya, 25 December 2026: the NGOs asked not to show this. Keep it unset.
 * Rupees from every entry that go to the NGO partners (developer guide 4.6, 10.1).
 * [Maya to confirm.] While null, no "amount raised" figure shows anywhere.
 */
export const perEntryDonation: number | null = null;

/**
 * Name-the-stallion public vote (developer guide 7, P3). [Maya to give the names
 * to choose from, and the closing date.] While the list is empty the vote page does not exist.
 */
export const stallionVote: { names: string[]; closes: string } = { names: [], closes: "2027-03-01T23:59:59+05:30" };

export const givingLine = "A portion of our profits goes to animal care and NGO partners";

/** Where every "Book Now" button goes: the page with the four things to book (Maya, December 2026). */
export const bookHref = "/book";

export const dates = {
  virtualStart: "2027-02-01T00:00:00+05:30",
  virtualClose: "2027-02-07T23:59:59+05:30" as string | null, // Maya, 20 December 2026: 1 to 7 February 2027
  // Targets midnight until the flag-off time is announced.
  raceDay: "2027-03-14T00:00:00+05:30",
};

export type TimerSpec = {
  id: string;
  target: string;
  label: string;
  dateText: string;
  zeroMessage: string;
};

export const timers = {
  virtual: {
    id: "virtual",
    target: dates.virtualStart,
    label: "Virtual Run starts in",
    dateText: "1 February 2027",
    zeroMessage: "The Virtual Run is live. Start running.",
  },
  race: {
    id: "race",
    target: dates.raceDay,
    label: "Race Day in",
    dateText: "14 March 2027",
    zeroMessage: "It is Race Day. See you at Gachibowli.",
  },
} satisfies Record<string, TimerSpec>;

/** The top menu, in Maya's order (20 December 2026). Book Now sits beside it. */
export const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/categories", label: "Categories" },
  { href: "/prizes", label: "Prizes" },
  { href: "/workshops", label: "Workshops" },
  { href: "/ngos", label: "Participating NGOs" },
  { href: "/sponsorship", label: "Sponsorship" },
] as const;

export const legalLinks = [
  { href: "/terms", label: "Terms" },
  { href: "/waiver", label: "Participant Waiver" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/privacy", label: "Privacy Policy" },
];

/** Redesign brief, scene 3: for the ones who run on deadlines. */
export const deadlineLines = [
  "You answer at midnight. You reply before the alarm.",
  "You’ve hit every target this year except one: you.",
  "Stallion is one Sunday that belongs to your body, not your calendar.",
];

export const pillars = [
  { title: "Run on your schedule", body: "The virtual run fits around meetings, anywhere in India." },
  { title: "Learn, then recover", body: "21 free workshops, before and after." },
  { title: "Earn your place", body: "The fastest virtual runners win a premium Race Day place." },
  { title: "Run for something", body: "Profits support animal care, children’s schooling and the NGOs who do this work." },
];

/**
 * NGO partners, in the order shown. To add one: put its logo in assets/ngo, prepare
 * it with scripts/ngo-logos.mjs (it must read well on navy) and list it here. `url`
 * is the NGO's website; while null the logo is not a link.
 */
// Items #4 and #5, from the NGOs' own public information (28 November 2026). Kacche Raaste has no website online yet.
export const ngoPartnerDefaults: { name: string; logo: string; width: number; height: number; url: string | null; about: string }[] = [
  {
    name: "Animal Warriors Conservation Society",
    logo: "/ngo/animal-warriors.webp",
    width: 900,
    height: 399,
    url: "https://www.awcsindia.org",
    about: "A Hyderabad charity that rescues and treats injured and stray animals, birds and snakes, runs a shelter at Ameenpur, and teaches communities to live alongside wildlife.",
  },
  {
    name: "Kacche Raaste Nature Awareness Center",
    logo: "/ngo/kacche-raaste.webp",
    width: 1024,
    height: 409,
    url: null,
    about: "A nature awareness park at Annaram, near Hyderabad, where children and families learn about birds, reptiles, forests and sustainable living through guided walks and hands-on sessions.",
  },
  // Logo from Maya, 30 November 2026. Website and a line about their work still to come from her.
  {
    name: "WildTales Foundation",
    logo: "/ngo/wildtales.webp",
    width: 900,
    height: 623,
    url: null,
    about: "Our newest NGO partner for wildlife. More about their work coming soon.",
  },
];

const ngoEdits = (siteSettings as { ngo?: Record<string, { about?: string; url?: string }> }).ngo ?? {};
/** NGO partners with the team's text edits from /admin/content. */
export const ngoPartners = ngoPartnerDefaults.map((n) => ({ ...n, about: ngoEdits[n.name]?.about || n.about, url: ngoEdits[n.name]?.url || n.url }));

export type Tier = {
  name: string;
  distance: string;
  km: number;
  price: number;
  bestFor: string;
};

export const tiers: Tier[] = [
  { name: "Trot", distance: "5 km", km: 5, price: 599, bestFor: "Your first step back to yourself." },
  { name: "Canter", distance: "8 km", km: 8, price: 699, bestFor: "A little further than last time." },
  { name: "Gallop", distance: "10 km", km: 10, price: 799, bestFor: "The classic benchmark, the one you’ll talk about." },
  { name: "Charge", distance: "15 km", km: 15, price: 899, bestFor: "For when 10 stopped being enough." },
  { name: "Half Stallion", distance: "21 km", km: 21, price: 1199, bestFor: "Half the distance, all the pride." },
  { name: "Full Stallion", distance: "42 km", km: 42, price: 1299, bestFor: "The whole race. The whole you." },
  {
    name: "Two-Day Stallion",
    distance: "25 km a day for two days (50 km total)",
    km: 50,
    price: 1599,
    bestFor: "25 km today, 25 km tomorrow. Stamina, proven.",
  },
];
priced(tiers, (t) => `v-${t.km}`);

export const twoDayCopy = "Two days. 25 km each day. 50 km in total. For the runner who wants more than a marathon.";

// Confirmed by Maya (28 November 2026): no price includes GST.
export const priceNote = "All prices exclude GST, charged at 18% or as applicable." as string | null;

/**
 * Early-bird offers, one per event. While set and before its deadline, each
 * package shows the standard price struck through beside the early-bird price,
 * with a countdown to the deadline. Fill in when decided, for example:
 * virtual: { ends: "2026-12-31T23:59:59+05:30", prices: { Trot: 499, Canter: 599 } }
 */
export type EarlyBird = { ends: string; prices: Record<string, number> };
export const earlyBird: { virtual: EarlyBird | null; official: EarlyBird | null } = {
  virtual: null, // [early-bird prices and end date]
  official: null, // [early-bird prices and end date]
};

/**
 * Places per package (developer guide 6, "Inventory"): when a package's paid
 * places reach its limit, it shows "Sold out" and cannot be booked. Race Day
 * numbers are the BIB range sizes in Maya's tracker (lib/bibs.ts), since no
 * more BIBs exist beyond them; Black Stallion VIP is the top of her "20–30 spots".
 * [Maya to confirm exact numbers.] null = no limit (the Virtual Run).
 */
export const placeLimits: Record<string, number | null> = {
  "Black Stallion VIP": 30,
  Mustang: 100,
  Clydesdale: 250,
  Premium: 300,
  Standard: 500,
  Basic: 1000,
  Stud: 300,
};
/** "Only N left" shows once places drop to this; Signature packages always show their places left. */
export const showPlacesLeftBelow: number = siteSettings.showPlacesLeftBelow ?? 30;

export const everyRunnerGets = [
  "A finisher's medal shipped to your home",
  "A goodie bag shipped to your home",
  "Free workshops with the Stallion team, for runners who can attend in Hyderabad",
  "A chance to win",
];

export const winnersGet = [
  "A prize", // [prize details]
  "Public recognition on our channels",
  "A trophy delivered to your home",
  "A premium ticket to the official Stallion Marathon on 14 March 2027, valid for any race category you choose",
];

/**
 * Virtual Run rules (item #22). Decided 28 November 2026 without waiting for
 * Maya; change any line here and the Virtual Run page, FAQ and booking emails
 * follow.
 */
export const virtualApps = "Strava, Garmin Connect, Nike Run Club, Google Fit, Apple Fitness, Samsung Health or Adidas Running";
/** The last day to send proof (Maya, 21 December 2026: 7 February, the last day of the run). While null, no date is shown. */
export const virtualSubmitBy: string | null = "7 February 2027";
/** When the Virtual Run winners are announced, such as "14 February 2027". [Maya to give the new date.] */
export const virtualWinnersOn: string | null = null;
// Maya, 21 December 2026: winners are announced after the run.
export const virtualWinnersLine = virtualWinnersOn ? `Winners are announced on ${virtualWinnersOn}.` : "Winners are announced after the run.";
export const virtualSubmitByLine = virtualSubmitBy ? `Send it by ${virtualSubmitBy}.` : "The last date to send it will be shared before the run starts.";
export const virtualSubmitHow = `Send a screenshot of your run, with your booking number, on WhatsApp to ${site.whatsappDisplay}. ${virtualSubmitByLine}`;
export const virtualRules = [
  {
    label: "Proof of run",
    value: `A screenshot from ${virtualApps} showing your name, the date, the distance and your time. Treadmill runs count, with a photo of the treadmill screen.`,
    note: virtualSubmitHow,
  },
  {
    label: "One go",
    value: "Each distance is one continuous run, recorded as a single activity; short stops are fine. Two-Day Stallion: 25 km on each of any two days from 1 to 7 February, each day in one go.",
  },
  {
    label: "Choosing winners",
    value: "The fastest finishing time in each distance, for men and women separately, from accepted proof.",
    note: virtualWinnersLine,
  },
  {
    label: "Delivery",
    value: "Medals and goodie bags go anywhere in India with a courier pin code, dispatched within 3 to 4 weeks of the results.",
    note: "You get a tracking number on WhatsApp or email. If an address is wrong, we contact you once; sending again is at your cost.",
  },
  {
    label: "Refunds",
    value: "Tickets are non-refundable.",
    note: "See the refund policy.",
  },
];

export const virtualSteps = [
  { title: "Book", body: `Book your distance ${bookWhere}.` },
  { title: "Run", body: "Run between 1 and 7 February 2027, anywhere you like." },
  { title: "Submit", body: `Send a screenshot of your run with your booking number on WhatsApp. ${virtualSubmitByLine}` },
  { title: "Results", body: virtualWinnersLine },
  { title: "Receive", body: "Receive your medal and goodie bag at home. Winners also receive their trophy and prize." },
];

export const venue = {
  name: "Gachibowli Stadium",
  fullName: "GMC Balayogi Gachibowli Stadium",
  address: "GMC Balayogi Gachibowli Stadium, Gachibowli Sports Complex, Hyderabad",
  /** Maya, 25 December 2026: no exact number of runners anywhere, only that it is a big event. */
  size: "A big event for Hyderabad",
  date: "Sunday 14 March 2027",
};


/* ---------- Official Run Packages (Chapter I, Hyderabad) ---------- */

export type StudPackage = {
  distance: string;
  km: number;
  price: number;
};

export const studPackages: StudPackage[] = [
  { distance: "1 km", km: 1, price: 455 },
  { distance: "2 km", km: 2, price: 599 },
  { distance: "3 km", km: 3, price: 649 },
];
priced(studPackages, (p) => `stud-${p.km}`);

export const studInclusions: { label: string; value: string | boolean }[] = [
  { label: "Breakfast", value: true },
  { label: "T-shirt", value: true },
  { label: "BIB ticket", value: true },
  { label: "Refreshments", value: true },
  { label: "Run type", value: "Fun run" },
  { label: "Certificate", value: "Certificate (no medal)" },
  { label: "Finisher medal", value: false },
];

export type OfficialDistancePrice = {
  distance: string;
  km: number;
  /** null: this distance is not sold in this tier (33, 42 and 50 km are Premium only). */
  basic: number | null;
  standard: number | null;
  premium: number;
  /** A name of its own (Maya, 21 Dec 2026: the 50 km is the "Ultra Marathon"; the event name stays Stallion Marathon). */
  title?: string;
};

export const officialDistancePrices: OfficialDistancePrice[] = [
  { distance: "5 km", km: 5, basic: 799, standard: 1299, premium: 1499 },
  { distance: "8 km", km: 8, basic: 999, standard: 1499, premium: 1899 },
  { distance: "10 km", km: 10, basic: 1299, standard: 1899, premium: 2299 },
  { distance: "12 km", km: 12, basic: 1499, standard: 2199, premium: 2499 },
  { distance: "15 km", km: 15, basic: 1699, standard: 2399, premium: 2699 },
  { distance: "21 km", km: 21, basic: 1899, standard: 2599, premium: 2999 },
  // Maya, 21 December 2026: 33, 42 and 50 km are Premium only, at the BookMyShow prices.
  { distance: "33 km", km: 33, basic: null, standard: null, premium: 3299 },
  { distance: "42 km", km: 42, basic: null, standard: null, premium: 3699 },
  { distance: "50 km", km: 50, basic: null, standard: null, premium: 4199, title: "Ultra Marathon" },
];
for (const d of officialDistancePrices) {
  if (d.basic !== null) d.basic = savedPrices[`basic-${d.km}`] ?? d.basic;
  if (d.standard !== null) d.standard = savedPrices[`standard-${d.km}`] ?? d.standard;
  d.premium = savedPrices[`premium-${d.km}`] ?? d.premium;
}
/** Distances sold in every tier (5 to 21 km). */
export const allTierDistances = officialDistancePrices.filter((d) => d.basic !== null && d.standard !== null);

export type TierInclusionRow = {
  label: string;
  basic: string | boolean;
  standard: string | boolean;
  premium: string | boolean;
};

export const officialTierInclusions: TierInclusionRow[] = [
  { label: "Breakfast", basic: true, standard: true, premium: "Buffet breakfast" },
  { label: "T-shirt", basic: true, standard: true, premium: true },
  { label: "BIB ticket", basic: true, standard: true, premium: true },
  { label: "Refreshments", basic: true, standard: true, premium: true },
  { label: "Run type", basic: "Fun run (untimed)", standard: "Timed", premium: "Timed" },
  { label: "Certificate", basic: "Participation e-certificate", standard: "Finisher certificate", premium: "Finisher certificate" },
  { label: "Finisher medal", basic: false, standard: true, premium: true },
  { label: "Health check", basic: false, standard: "Vitals / BP and BMI", premium: "General health check-up: diabetes / blood sugar" },
  { label: "Goodie bag", basic: false, standard: true, premium: true },
  { label: "Workshop", basic: false, standard: true, premium: true },
  { label: "BIB delivery at home", basic: false, standard: false, premium: true },
  { label: "Weekly membership", basic: false, standard: false, premium: true },
  { label: "Special edition key chain", basic: false, standard: true, premium: true },
  { label: "Special edition wrist band", basic: false, standard: true, premium: true },
  { label: "Metal-engraved water bottle", basic: false, standard: false, premium: true },
];

export type SignaturePackage = {
  id: string;
  name: string;
  price: number;
  badge: string;
  subtitle: string;
  featured?: boolean;
  groups: { title: string; items: string[] }[];
};

export const signaturePackages: SignaturePackage[] = [
  {
    id: "clydesdale",
    name: "Clydesdale",
    price: 9999,
    badge: "All-in race package",
    subtitle: "Any race category with timed chip, home BIB delivery, pick-up & drop, and 127-test health checkup.",
    groups: [
      {
        title: "Inclusions",
        items: ["Any race category", "Timed chip", "BIB ticket", "Refreshments", "Breakfast buffet", "Finisher medal", "Finisher certificate"],
      },
      {
        title: "Event gear",
        items: ["Event T-shirt", "Laser-engraved key & bottle", "Special edition", "Surprise goodie bag"],
      },
      {
        title: "Convenience",
        items: ["BIB delivered at home", "Pick-up and drop service", "Professional photos"],
      },
      {
        title: "Health & community",
        items: ["127 tests health checkup", "Weekly membership", "Any 2 workshops"],
      },
    ],
  },
  {
    id: "mustang",
    name: "Mustang",
    price: 25000,
    badge: "Elite experience",
    subtitle: "Separate start, special-edition kit, blood test at home, monthly membership, and all workshops.",
    groups: [
      {
        title: "Inclusions",
        items: ["Any race category", "Separate start", "Timed chip", "BIB ticket", "Refreshments", "Breakfast buffet", "Finisher medal", "Finisher certificate"],
      },
      {
        title: "Gear",
        items: ["Special edition T-shirt / shorts", "Laser-engraved key / bottle", "Surprise goodie bag"],
      },
      {
        title: "Convenience",
        items: ["BIB delivered at home", "Pick-up and drop", "Professional photos"],
      },
      {
        title: "Health & community",
        items: ["Blood test at home", "Monthly membership", "All workshops"],
      },
    ],
  },
  {
    id: "black-stallion-vip",
    name: "Black Stallion VIP",
    price: 50000,
    badge: "Limited 20–30 spots",
    subtitle: "Private lounge, flag-off host invitation, personal assistant, Founder / HNI networking, and custom merch.",
    featured: true,
    groups: [
      {
        title: "VIP experience",
        items: ["Private lounge access", "Flag-off host invitation", "Separate start", "Personal assistant", "Wake-up call"],
      },
      {
        title: "Network & impact",
        items: ["Founder / HNI networking", "Think Tank community", "NGO access"],
      },
      {
        title: "Gear",
        items: ["Custom race merch"],
      },
      {
        title: "Convenience & health",
        items: ["Pick-up & drop", "Full blood checkup at home", "Lemerian monthly pass"],
      },
    ],
  },
];
priced(signaturePackages, (p) => p.id);

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** "From" prices for buttons and summaries, worked out from the package prices so they follow any change. */
export const fromPrice = {
  virtual: inr(Math.min(...tiers.map((t) => t.price))),
  kids: inr(Math.min(...studPackages.map((p) => p.price))),
  race: inr(Math.min(...allTierDistances.map((d) => d.basic!))),
  raceTop: inr(Math.max(...officialDistancePrices.map((d) => d.premium))),
  vip: inr(Math.max(...signaturePackages.map((p) => p.price))),
};
const sig = (id: string) => inr(signaturePackages.find((p) => p.id === id)?.price ?? 0);

export const raceFacts = [
  { label: "Event", value: "Stallion Marathon, Chapter I" },
  { label: "Date", value: "Sunday 14 March 2027" },
  { label: "Venue", value: venue.address },
  { label: "Start time and flag-off", value: raceTime },
  { label: "Size", value: "A big event for Hyderabad" },
  { label: "Distances and prices", value: `1–3 km Kids (from ${fromPrice.kids}) · 5–50 km (from ${fromPrice.race}) · VIP up to ${fromPrice.vip}` },
  { label: "Bookings", value: bookingChannelsText },
  { label: "Organiser", value: site.organiser },
];

export const officialWorkshopNote = "Workshops are held separately from race day. Race Day packages include one free workshop (Clydesdale two, Mustang all); each extra one is ₹200 + GST, added when you book.";

export type Workshop = {
  id: string;
  title: string;
  body: string;
  /** The partner NGO that runs it, when one does (item #7). */
  by?: string;
  phase: "before" | "after";
};

/**
 * Nature Engagement & Citizen Science Programme by WildTales Foundation,
 * first planned for 14 to 20 March 2027 (proposal PDF; Maya said add it, 30 November 2026).
 * Maya, 1 December 2026: held at Lemerian; ₹200 a person, free with a race
 * package. Maya, 30 December 2026: not in January any more, it will be after the
 * marathon (no dates yet).
 */
export const natureWeek = {
  title: "Nature Engagement & Citizen Science Programme",
  by: "WildTales Foundation",
  venue: "Lemerian, Banjara Hills, Hyderabad",
  freeFor: "Free if you've booked a Stallion race package",
  intro:
    "Explore butterflies and their habitats on a guided walk, and use Merlin Bird ID to identify birds by sight and sound.",
  activities: [
    {
      label: "Butterflies & Us",
      value: "Butterfly behaviour, life cycles, host plants, pollination and habitats, through close observation and simple challenges.",
      note: "Guided walk · school students",
    },
    {
      label: "Birds with Merlin",
      value: "Identify birds by sight and sound with Merlin Bird ID by Cornell Lab, then try it on a short guided birding walk.",
      note: "Bird Identification with Merlin · workshop · school and college students",
    },
  ],
  outcomes:
    "Learn how host plants support butterflies and practise recognising local birds.",
  pending: "After the marathon. We will share the dates soon.",
};

/** The workshop plan in Maya's project PDF, in its order (24 December 2026). */
export const workshops: Workshop[] = [
  { id: "w01", phase: "before", title: "How to Run", body: "Pace, breathing and form for your first or fastest run." },
  { id: "w02", phase: "before", title: "How to Golf", body: "A calm, skilful game you can take up at any age." },
  { id: "w03", phase: "before", title: "Diet for a Working Day", body: "Eat for energy when you sit at a desk all day." },
  { id: "w18", phase: "after", title: "Butterflies and Us", body: "A guided walk among butterflies and their habitats.", by: "WildTales Foundation" },
  { id: "w19", phase: "after", title: "Birds with Merlin", body: "Identify birds by sight and sound with Merlin Bird ID.", by: "WildTales Foundation" },
  { id: "w13", phase: "before", title: "Snake Awareness Programme", body: "The different kinds of snakes and the habitats they live in.", by: "Kacche Raaste Nature Awareness Center" },
  { id: "w14", phase: "before", title: "Reptile Interaction", body: "How reptiles react and where they live, from the largest plant-eating lizard to desert lizards.", by: "Kacche Raaste Nature Awareness Center" },
  { id: "w15", phase: "after", title: "Heart Health", body: "Simple habits that look after your heart." },
  { id: "w16", phase: "after", title: "Why Regular Health Checkups Are Important", body: "What a checkup can tell you, and why not to put it off." },
  { id: "w17", phase: "after", title: "Introduction to Python", body: "A 20-hour class for people who are new to coding." },
  { id: "w06", phase: "after", title: "Beating Short Attention Span", body: "Focus habits that work in a distracted world." },
  { id: "w07", phase: "after", title: "Cognitive Intelligence", body: "Train how you think, decide and remember." },
  { id: "w08", phase: "after", title: "Psychological Wellbeing", body: "Tools for a steadier mind." },
  { id: "w10", phase: "after", title: "How to Pitch and Sell", body: "Say what you do so people want it." },
  { id: "w20", phase: "after", title: "Personal Hygiene", body: "Everyday habits that keep you and the people around you well." },
  { id: "w21", phase: "after", title: "Save the Sparrow", body: "Why sparrows need our help, and what you can do.", by: "Animal Warriors Conservation Society" },
  { id: "w22", phase: "after", title: "How to Meditate", body: "A simple way to sit, breathe and settle your mind." },
  { id: "w05", phase: "after", title: "Self-Defence", body: "Practical moves and awareness to stay safe." },
  { id: "w23", phase: "after", title: "How to Make Your LinkedIn Profile", body: "Build a profile that shows what you can do." },
  { id: "w24", phase: "after", title: "How to Communicate Effectively", body: "Speak and write so people understand you." },
  { id: "w04", phase: "after", title: "Physical Wellbeing", body: "Recover well and keep your body moving." },
];

/** The same workshops by subject, so the Workshops page is quick to look through (Maya, 30 December 2026: "too much text"). */
export const workshopGroups = [
  { title: "Move", ids: ["w01", "w02", "w05", "w04"] },
  { title: "Feel good", ids: ["w03", "w15", "w16", "w08", "w22", "w20"] },
  { title: "Animals and nature", ids: ["w13", "w14", "w21", "w18", "w19"] },
  { title: "Work and learning", ids: ["w17", "w06", "w07", "w10", "w23", "w24"] },
].map((g) => ({ title: g.title, items: g.ids.map((id) => workshops.find((w) => w.id === id)!) }));

/** Redesign brief, scene 8: the four causes. A partner is shown once it is confirmed. */
export const causes = [
  { id: "animal-care", title: "Animal care", body: "Food, medicine and rescue for animals who can’t ask for help.", partner: "Animal Warriors Conservation Society" },
  { id: "schooling", title: "Children’s schooling", body: "A school year, a uniform, a reason to keep going.", partner: null },
  { id: "nature", title: "Nature", body: "Teaching children to love the wild while it’s still here.", partner: "Kacche Raaste Nature Awareness Center" },
  { id: "cemetery", title: "The animal cemetery", body: "A resting place with dignity for the companions who gave us everything.", partner: null },
] as { id: string; title: string; body: string; partner: string | null }[];

export const deraPillars = [
  { letter: "D", title: "Delicious", body: "A thank-you meal for jawans (army, navy, air force) and police personnel." },
  { letter: "E", title: "Education", body: "Support for children: stationery, hygiene education, school fees." },
  { letter: "R", title: "Respectable burial", body: "Dignified burial for stray animals." },
  { letter: "A", title: "Animal care", body: "Medical support, tree planting and green cover, adoption." },
];

export const bookingSteps = [
  "Choose your run: Virtual Run or Race Day.",
  "Choose your distance or package.",
  "Enter your details and accept the participant waiver.",
  "Pay securely.",
  "Receive your confirmation.",
];

export type Faq = { q: string; a: string };
export type FaqGroup = { group: string; items: Faq[] };

/** The FAQs as written here, before the team's edits from /admin/content. */
export const faqDefaults: FaqGroup[] = [
  {
    group: "General",
    items: [
      { q: "What is Stallion Marathon?", a: "A two-part running festival in Hyderabad: a Virtual Run from 1 to 7 February 2027, then Race Day on 14 March 2027 at Gachibowli Stadium." },
      { q: "Where can I book?", a: hasBookMyShow ? "On this website and on BookMyShow." : "On this website: tap Book Now at the top of any page." },
      { q: "Who do I contact?", a: `Call ${site.phoneDisplay} or email ${site.email}.` },
    ],
  },
  {
    group: "Virtual Run",
    items: [
      { q: "When does the virtual run start and end?", a: `It runs from 1 to 7 February 2027. ${virtualWinnersLine}` },
      { q: "Where do I run the virtual run?", a: "Anywhere you like." },
      { q: "What distances can I choose?", a: "5 km, 8 km, 10 km, 15 km, 21 km and 42 km, or the Two-Day Stallion: 25 km a day for two days, 50 km in total." },
      { q: "How much does it cost?", a: `${tiers.map((t) => `${t.km === 50 ? "Two-Day Stallion" : t.distance} ${inr(t.price)}`).join(", ")}.` },
      { q: "What do I get?", a: "A finisher's medal and a goodie bag delivered to your home, and free workshops if you can attend in Hyderabad." },
      { q: "What do winners get?", a: "A prize, recognition, a trophy delivered to your home, and a premium ticket to Race Day on 14 March 2027 in any category you choose." },
      { q: "How do I submit my run?", a: virtualSubmitHow },
      { q: "Which apps can I use? Can I run on a treadmill?", a: `${virtualApps}. The screenshot must show your name, the date, the distance and your time. Treadmill runs count, with a photo of the treadmill screen.` },
      { q: "Do I have to run the distance in one go?", a: "Yes. Each distance is one continuous run, recorded as a single activity; short stops are fine. For the Two-Day Stallion, run 25 km on each of any two days from 1 to 7 February, each day in one go." },
      { q: "How are winners chosen?", a: `By the fastest finishing time in each distance, for men and women separately, from accepted proof. ${virtualWinnersLine}` },
      { q: "When will my medal arrive?", a: "Medals and goodie bags go anywhere in India with a courier pin code, within 3 to 4 weeks of the results. You get a tracking number on WhatsApp or email." },
    ],
  },
  {
    group: "Race Day",
    items: [
      { q: "Where and when is Race Day?", a: "Sunday 14 March 2027 at GMC Balayogi Gachibowli Stadium, Hyderabad. We will share the start time one week before the race." },
      { q: "How big is the event?", a: "It is going to be a big event, with runners of every age and level, from a 1 km kids’ run to 50 km." },
      { q: "Who can take part?", a: "Anyone from Hyderabad, Secunderabad, Cyberabad or anywhere in India can join the run." },
      {
        q: "Are there age limits?",
        a: "The Stud fun runs (1, 2 and 3 km) are for children under 12, with a parent or guardian at the start and finish. Every runner accepts the terms when booking, and runners under 18 also tick a box confirming their parent or guardian has given permission. Any further age rules for a distance are shared before race day.",
      },
      {
        q: "Is it safe to run near the horse?",
        a: "Yes. The stallion is ridden by a trained equestrian and runs ahead of the field with his handlers, at a safe distance from runners. Please don't approach, touch or feed him, and follow the marshals. Full safety details come with your race-day information.",
      },
      { q: "Do prices include GST?", a: "No. GST is added at 18%, or as applicable, on every package." },
      {
        q: "What distances and packages are available?",
        a: `Stud kids fun runs (under 12) for ${studPackages.map((p) => `${p.distance} (${inr(p.price)})`).join(", ").replace(/, ([^,]*)$/, " and $1")}; 5, 8, 10, 12, 15 and 21 km in Basic, Standard and Premium, and 33, 42 and 50 km (the 50 km Ultra Marathon) in Premium only (${fromPrice.race} to ${fromPrice.raceTop}); plus Clydesdale (${sig("clydesdale")}), Mustang (${sig("mustang")}) and Black Stallion VIP (${fromPrice.vip}, limited to 20–30 spots).`,
      },
      {
        q: "Are workshops held on race day?",
        a: "No. Workshops are held separately from race day. Standard and Premium include one free workshop, Clydesdale two and Mustang all; Basic has none. Each extra workshop is ₹200 + GST, chosen from the list when you book. Virtual Run runners get one free workshop and can join it online or in person.",
      },
    ],
  },
  {
    group: "Workshops, schools and volunteers",
    items: [
      { q: "Are the workshops free?", a: "Yes, for virtual run participants who can attend in Hyderabad. If you aren’t participating in the marathon, our public workshops are ₹299 + GST for the first one and ₹200 + GST for each extra one." },
      { q: "Can my school or college take part?", a: "Yes. Stallion for Schools & Colleges brings an animal care and wildlife workshop to your campus. Register on the Schools & Colleges page." },
      { q: "Can I volunteer?", a: "Yes. Fill in the form on the Volunteers page and send it to us on WhatsApp." },
    ],
  },
  {
    group: "Money",
    items: [
      { q: "Can I get a refund?", a: "Tickets are non-refundable." },
      { q: "Where does the money go?", a: "A portion of our profits goes to animal care and NGO partners working on causes aligned with our four pillars." },
    ],
  },
];

type FaqEdits = { faq?: Record<string, { q?: string; a?: string; hidden?: boolean }>; faqAdded?: { group: string; q: string; a: string }[] };
const faqEdits = siteSettings as FaqEdits;
/** The FAQs on the site: the defaults with the team's edits (developer guide 5, admin). */
export const faqs: FaqGroup[] = (() => {
  const out = faqDefaults.map((g) => ({
    group: g.group,
    items: g.items
      .filter((f) => !faqEdits.faq?.[f.q]?.hidden)
      .map((f) => ({ q: faqEdits.faq?.[f.q]?.q || f.q, a: faqEdits.faq?.[f.q]?.a || f.a })),
  }));
  for (const x of faqEdits.faqAdded ?? []) {
    let g = out.find((o) => o.group === x.group);
    if (!g) out.push((g = { group: x.group, items: [] }));
    g.items.push({ q: x.q, a: x.a });
  }
  return out.filter((g) => g.items.length);
})();

/** Workshop counts, so every mention stays right when sessions change. */
export const workshopCount = {
  total: workshops.length,
  before: workshops.filter((w) => w.phase === "before").length,
  after: workshops.filter((w) => w.phase === "after").length,
};

/** A small number in words, for sentences ("Fourteen free sessions"). */
export const numberWord = (n: number) =>
  ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty", "Twenty-one"][n] ?? String(n);

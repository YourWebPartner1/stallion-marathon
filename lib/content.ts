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
 *  - Sector Challenges: registration form link. (Attribution, cut-off,
 *    leaderboard and announcement are set in challengeSteps, 28 November 2026.)
 *  - Brand and legal: dedicated email, partner NGOs, final legal wording.
 */

export const TBA = "To be announced";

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
  // Calls only on the number above; WhatsApp messages and the website forms go here (Maya, 28 November 2026).
  whatsapp: "7075701406",
  whatsappDisplay: "+91 70757 01406",
  email: "support@stallionmarathon.com" as string | null,
  // Company partnerships and sponsorship (Maya's Zoho mailbox, set up 30 November 2026).
  sponsorEmail: "sponsors@stallionmarathon.com",
  // Item #14 (28 November 2026): when the team answers calls and messages.
  officeHours: "Monday to Saturday, 10 am to 6 pm",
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
  "/runners",
  "/corporate",
  "/schools",
  "/stable-squad",
  "/giving-back",
  "/book",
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

export const forms = {
  // Sector Challenges registration form, [form link] in the content document.
  challengeUrl: null as string | null,
};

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
  { label: "Workshops and schools", value: "Support workshop sessions and school visits with the Stallion team and partner NGOs.", note: "January to March 2027, weekends" },
  { label: "Packing and dispatch", value: "Pack Virtual Run medals and goodie bags for delivery across India.", note: "Late January to February 2027" },
];
/**
 * Sponsorship tiers for the Companies page (change brief, 30 November 2026).
 * Indicative inclusions; prices and the final package are shared on enquiry.
 * NOT SHOWN: Maya (30 November 2026) doesn't want sponsor tiers on the site yet;
 * sponsors use the Partner with us form. Kept here for when she does.
 */
export const sponsorTiers = [
  {
    name: "Title Partner",
    note: "One partner only",
    items: ["Event named with your brand", "Logo on BIBs, T-shirts, medals and the start and finish arch", "Stage moment on race day", "Team entries and a corporate wellness day", "Featured across the website and our channels"],
  },
  {
    name: "Presenting Partner",
    note: "Up to two partners",
    items: ["“Presented by” mention with the event name", "Logo on T-shirts and race-day branding", "Stall at the race-day venue", "Team entries for your people", "Featured on the website and our channels"],
  },
  {
    name: "Associate Partner",
    note: "Limited places",
    items: ["Logo on race-day branding and the website", "Stall or sampling at the venue", "Team entries for your people", "Mentions on our channels"],
  },
  {
    name: "CSR and Community Partner",
    note: "For CSR teams and in-kind support",
    items: ["Your CSR alongside our animal-care and NGO work", "Co-branded workshops or school sessions", "Impact report after the event", "Mentions on the website and our channels"],
  },
];

/** Volunteer perks, word for word from Maya's change brief (30 November 2026). */
export const stableSquadBenefits = [
  "Official Stable Squad T-shirt and cap",
  "Certificate of volunteering (useful for college and CV)",
  "Meals and refreshments on event day",
  "Networking with corporate partners, NGO teams and race organisers",
  "Meet-and-greet and photos with the lead stallion and equestrian",
  "Exclusive Stable Squad medal or badge",
  "Free entry to the virtual run",
  "Priority or discounted entry to the next edition",
  "Volunteer appreciation evening with partners",
  "Shout-out on Stable Squad social media posts",
  "Behind-the-scenes training and event-management experience",
];

export const volunteerShifts =
  "Race-day shifts run from early morning (about 3:30 am) to late morning (about 11 am); the exact reporting time is sent once the flag-off time is set. Shifts before race day are 3 to 4 hours, mostly on weekends.";

/** Until a separate form is supplied, challenges register on the Companies page. */
export const challengeHref = forms.challengeUrl ?? "/corporate#register-organisation";

/**
 * The four audiences (Maya's change brief, 30 November 2026). Each has its own
 * page with only its own content; the hero shows the four as big buttons.
 */
export const audiences = [
  { href: "/runners", label: "I’m a Runner", short: "Runners" },
  { href: "/corporate", label: "I’m a Company", short: "Companies" },
  { href: "/schools", label: "I’m a School", short: "Schools" },
  { href: "/stable-squad", label: "Join the Stable Squad", short: "Stable Squad" },
] as const;

/** The hero's "runners booked" line appears once this many runners have paid (change brief: "when numbers grow"). */
export const bookingCountShowsFrom = 200;

/**
 * What we give back. Maya (30 November 2026): say a portion of profits goes to
 * NGOs, but never show how much.
 */
export const givingLine = "A portion of our profits goes to animal care and NGO partners";

/** Where a "Book" button should go. */
/** Where a "Book" button goes: straight to the booking form. */
export const bookHref = "/book#booking";

export const dates = {
  virtualStart: "2027-01-19T00:00:00+05:30",
  virtualClose: "2027-01-26T23:59:59+05:30" as string | null, // confirmed 27 November 2026: 19 to 26 January 2027
  winners: "2027-01-26T00:00:00+05:30",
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
    dateText: "19 January 2027",
    zeroMessage: "The Virtual Run is live. Start running.",
  },
  winners: {
    id: "winners",
    target: dates.winners,
    label: "Winners announced in",
    dateText: "26 January 2027",
    zeroMessage: "It is Republic Day. Winners announced today.",
  },
  race: {
    id: "race",
    target: dates.raceDay,
    label: "Race Day in",
    dateText: "14 March 2027",
    zeroMessage: "It is Race Day. See you at Gachibowli.",
  },
} satisfies Record<string, TimerSpec>;

export const nav = [
  { href: "/runners", label: "Runners" },
  { href: "/virtual-run", label: "Virtual Run" },
  { href: "/official-run", label: "Official Run" },
  { href: "/workshops", label: "Workshops" },
  { href: "/corporate", label: "Companies" },
  { href: "/schools", label: "Schools & Colleges" },
  { href: "/stable-squad", label: "Stable Squad" },
  { href: "/giving-back", label: "Giving Back" },
  { href: "/faq", label: "FAQ" },
] as const;

export const footerLinks = [
  { href: "/", label: "Home" },
  ...nav,
  { href: "/book", label: "Book Now" },
  { href: "/contact", label: "Contact" },
];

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
  { title: "Learn, then recover", body: "14 free workshops, before and after." },
  { title: "Earn your place", body: "The fastest virtual runners win a premium Race Day place." },
  { title: "Run for something", body: "Profits support animal care, children’s schooling and the NGOs who do this work." },
];

/**
 * NGO partners, in the order shown. To add one: put its logo in assets/ngo, prepare
 * it with scripts/ngo-logos.mjs (it must read well on navy) and list it here. `url`
 * is the NGO's website; while null the logo is not a link.
 */
// Items #4 and #5, from the NGOs' own public information (28 November 2026). Kacche Raaste has no website online yet.
export const ngoPartners: { name: string; logo: string; width: number; height: number; url: string | null; about: string }[] = [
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
export const virtualSubmitBy = "26 January 2027, 12 noon";
export const virtualSubmitHow = `Send a screenshot of your run, with your booking number, on WhatsApp to ${site.whatsappDisplay} by ${virtualSubmitBy}.`;
export const virtualRules = [
  {
    label: "Proof of run",
    value: `A screenshot from ${virtualApps} showing your name, the date, the distance and your time. Treadmill runs count, with a photo of the treadmill screen.`,
    note: virtualSubmitHow,
  },
  {
    label: "One go",
    value: "Each distance is one continuous run, recorded as a single activity; short stops are fine. Two-Day Stallion: 25 km on each of any two days from 19 to 26 January, each day in one go.",
  },
  {
    label: "Choosing winners",
    value: "The fastest finishing time in each distance, for men and women separately, from accepted proof.",
    note: "Winners are announced on Republic Day, 26 January 2027.",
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
  { title: "Book", body: "Book your distance on this website or on BookMyShow." },
  { title: "Run", body: "Run between 19 and 26 January 2027, anywhere you like." },
  { title: "Submit", body: "Send a screenshot of your run with your booking number on WhatsApp by 26 January 2027, 12 noon." },
  { title: "Results", body: "Watch for results on Republic Day, 26 January 2027." },
  { title: "Receive", body: "Receive your medal and goodie bag at home. Winners also receive their trophy and prize." },
];

export const venue = {
  name: "Gachibowli Stadium",
  fullName: "GMC Balayogi Gachibowli Stadium",
  address: "GMC Balayogi Gachibowli Stadium, Gachibowli Sports Complex, Hyderabad",
  runners: "Up to 30,000",
  date: "Sunday 14 March 2027",
};

export const raceFacts = [
  { label: "Event", value: "Stallion Marathon, Chapter I" },
  { label: "Date", value: "Sunday 14 March 2027" },
  { label: "Venue", value: venue.address },
  { label: "Start time and flag-off", value: TBA },
  { label: "Expected participation", value: "Up to 30,000 runners" },
  { label: "Distances and prices", value: "1–3 km Kids (from ₹455) · 5–21 km (from ₹799) · VIP up to ₹50,000" },
  { label: "Bookings", value: "Official website and BookMyShow" },
  { label: "Organiser", value: site.organiser },
];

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
  basic: number;
  standard: number;
  premium: number;
};

export const officialDistancePrices: OfficialDistancePrice[] = [
  { distance: "5 km", km: 5, basic: 799, standard: 1299, premium: 1499 },
  { distance: "8 km", km: 8, basic: 999, standard: 1499, premium: 1899 },
  { distance: "10 km", km: 10, basic: 1299, standard: 1899, premium: 2299 },
  { distance: "12 km", km: 12, basic: 1499, standard: 2199, premium: 2499 },
  { distance: "15 km", km: 15, basic: 1699, standard: 2399, premium: 2699 },
  { distance: "21 km", km: 21, basic: 1899, standard: 2599, premium: 2999 },
];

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
  { label: "Workshop", basic: false, standard: true, premium: "Any one" },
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

export const officialWorkshopNote = "Workshops are held separately from race day and can be booked as an add-on at checkout.";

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
 * 14 to 20 March 2027 (proposal PDF; Maya said add it, 30 November 2026).
 * Maya, 1 December 2026: held at Lemerian; ₹200 a person, free with a race
 * package. Timings and sign-up still to come.
 */
export const natureWeek = {
  title: "Nature Engagement & Citizen Science Programme",
  by: "WildTales Foundation",
  dates: "14 to 20 March 2027",
  venue: "Lemerian, Banjara Hills, Hyderabad",
  price: "₹200 + GST a person",
  freeFor: "Free if you've booked a Stallion race package",
  intro:
    "A week of nature-based learning and citizen science after race day, for participants and school students: observe, explore and use your phone to identify and record the wildlife around you.",
  activities: [
    {
      label: "Moth Watching",
      value: "Light-based observation of nocturnal insects: moth diversity, identification, ecology and their role in nature.",
      note: "Discovering the Night · evening session · participants and students",
    },
    {
      label: "Butterflies & Us",
      value: "Butterfly behaviour, life cycles, host plants, pollination and habitats, through close observation and simple challenges.",
      note: "Guided walk · school students",
    },
    {
      label: "iNaturalist: Connect",
      value: "Use your smartphone to identify species, record observations and join a community of nature observers.",
      note: "Digital Tools for Connecting with Nature · workshop · participants and school students",
    },
    {
      label: "iNaturalist in Practice",
      value: "Take useful photos, upload observations, review AI suggestions, add locations and contribute records responsibly.",
      note: "Digital Tools for Documenting Nature · outdoor session · participants and students",
    },
    {
      label: "Birds with Merlin",
      value: "Identify birds by sight and sound with Merlin Bird ID by Cornell Lab, then try it on a short guided birding walk.",
      note: "Bird Identification with Merlin · workshop · school and college students",
    },
  ],
  outcomes:
    "More curiosity about biodiversity, practical skills to observe and identify species, and the confidence to use citizen-science apps to record what you find.",
  pending: "Session timings and sign-up details will be announced here soon.",
};

export const workshops: Workshop[] = [
  { id: "w01", phase: "before", title: "How to Run", body: "Pace, breathing and form for your first or fastest run." },
  { id: "w02", phase: "before", title: "How to Golf", body: "A calm, skilful game you can take up at any age." },
  { id: "w03", phase: "before", title: "Diet for a Working Day", body: "Eat for energy when you sit at a desk all day." },
  { id: "w13", phase: "before", title: "Snake Awareness Programme", body: "The different kinds of snakes and the habitats they live in.", by: "Kacche Raaste Nature Awareness Center" },
  { id: "w14", phase: "before", title: "Reptile Interaction", body: "How reptiles react and where they live, from the largest plant-eating lizard to desert lizards.", by: "Kacche Raaste Nature Awareness Center" },
  { id: "w04", phase: "after", title: "Physical Wellbeing", body: "Recover well and keep your body moving." },
  { id: "w05", phase: "after", title: "Self-Defence", body: "Practical moves and awareness to stay safe." },
  { id: "w06", phase: "after", title: "Beating Short Attention Span", body: "Focus habits that work in a distracted world." },
  { id: "w07", phase: "after", title: "Cognitive Intelligence", body: "Train how you think, decide and remember." },
  { id: "w08", phase: "after", title: "Psychological Wellbeing", body: "Tools for a steadier mind." },
  { id: "w09", phase: "after", title: "How Gratitude Makes You a Millionaire", body: "Why gratitude shapes success and wealth." },
  { id: "w10", phase: "after", title: "How to Pitch and Sell", body: "Say what you do so people want it." },
  { id: "w11", phase: "after", title: "Protecting Your Data from Cybercrime", body: "Simple steps to stay safe online." },
  { id: "w12", phase: "after", title: "Handling Bullies", body: "Stay composed and stand up for yourself." },
];

export const headcountBands = ["1,000 to 4,999", "5,000 to 9,999", "10,000 or more"];

export const challenges = [
  { name: "Corporate Challenge", who: "Companies with 1,000 or more people", picked: "One overall winner", banded: false },
  { name: "Hospital Challenge", who: "Hospitals and healthcare organisations", picked: "One winner per headcount category", banded: true },
  { name: "Pharmacy Challenge", who: "Pharmacies and pharma organisations", picked: "One winner per headcount category", banded: true },
  { name: "Bank Challenge", who: "Banks", picked: "One winner per headcount category", banded: true },
];

export const challengePrizes = [
  { title: "HR Champion", body: "The HR lead who brings the most bookings wins ₹50,000 cash and a public mention." },
  { title: "Winning organisation", body: "A trophy, a stage mention on race day and special-edition medals for its participants." },
];

// Item #29 (28 November 2026): cut-off, how a booking counts, announcement, no public leaderboard.
export const challengeCutoff = "28 February 2027";
export const challengeSteps = [
  "The HR lead registers the organisation.",
  `Employees book on the official website and type the organisation's name in "Organisation or team". BookMyShow bookers send their booking ID and organisation name on WhatsApp to ${site.whatsappDisplay}.`,
  `Bookings are counted until ${challengeCutoff}. There is no public leaderboard: each registered HR lead can ask us for their organisation's count at any time.`,
  "Winners are announced on stage on race day, 14 March 2027.",
];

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
  "Choose your chapter: Virtual Run or Official Run.",
  "Choose your distance or package.",
  "Enter your details and accept the participant waiver.",
  "Pay securely.",
  "Receive your confirmation.",
];

export type Faq = { q: string; a: string };
export type FaqGroup = { group: string; items: Faq[] };

export const faqs: FaqGroup[] = [
  {
    group: "General",
    items: [
      { q: "What is Stallion Marathon?", a: "A two-part running festival in Hyderabad: a virtual run for Republic Day 2027 and the official race on 14 March 2027 at Gachibowli Stadium." },
      { q: "Where can I book?", a: "On this website and on BookMyShow." },
      { q: "Who do I contact?", a: `Call ${site.phoneDisplay} or email ${site.email}.` },
    ],
  },
  {
    group: "Virtual Run",
    items: [
      { q: "When does the virtual run start and end?", a: "It runs from 19 to 26 January 2027, ending on Republic Day. Winners are announced on 26 January 2027." },
      { q: "Where do I run the virtual run?", a: "Anywhere you like." },
      { q: "What distances can I choose?", a: "5 km, 8 km, 10 km, 15 km, 21 km and 42 km, or the Two-Day Stallion: 25 km a day for two days, 50 km in total." },
      { q: "How much does it cost?", a: "5 km ₹599, 8 km ₹699, 10 km ₹799, 15 km ₹899, 21 km ₹1,199, 42 km ₹1,299, Two-Day Stallion ₹1,599." },
      { q: "What do I get?", a: "A finisher's medal and a goodie bag delivered to your home, and free workshops if you can attend in Hyderabad." },
      { q: "What do winners get?", a: "A prize, recognition, a trophy delivered to your home, and a premium ticket to the official race on 14 March 2027 in any category you choose." },
      { q: "How do I submit my run?", a: virtualSubmitHow },
      { q: "Which apps can I use? Can I run on a treadmill?", a: `${virtualApps}. The screenshot must show your name, the date, the distance and your time. Treadmill runs count, with a photo of the treadmill screen.` },
      { q: "Do I have to run the distance in one go?", a: "Yes. Each distance is one continuous run, recorded as a single activity; short stops are fine. For the Two-Day Stallion, run 25 km on each of any two days from 19 to 26 January, each day in one go." },
      { q: "How are winners chosen?", a: "By the fastest finishing time in each distance, for men and women separately, from accepted proof. Winners are announced on Republic Day, 26 January 2027." },
      { q: "When will my medal arrive?", a: "Medals and goodie bags go anywhere in India with a courier pin code, within 3 to 4 weeks of the results. You get a tracking number on WhatsApp or email." },
    ],
  },
  {
    group: "Official Run",
    items: [
      { q: "Where and when is the official race?", a: "Sunday 14 March 2027 at GMC Balayogi Gachibowli Stadium, Hyderabad. Start time to be announced." },
      { q: "How many runners are expected?", a: "Up to 30,000." },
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
        a: "Stud kids fun runs (under 12) for 1 km (₹455), 2 km (₹599) and 3 km (₹649); 5, 8, 10, 12, 15 and 21 km in Basic, Standard and Premium tiers (₹799 to ₹2,999); plus Clydesdale (₹9,999), Mustang (₹25,000) and Black Stallion VIP (₹50,000, limited to 20–30 spots).",
      },
      {
        q: "Are workshops held on race day?",
        a: "No. Workshops are held separately from race day and can be booked as an add-on at checkout (or included in eligible packages).",
      },
    ],
  },
  {
    group: "Workshops and Challenges",
    items: [
      { q: "Are the workshops free?", a: "Yes, for virtual run participants who can attend in Hyderabad." },
      { q: "Can my company take part?", a: "Yes, through the Sector Challenges for Corporate, Hospital, Pharmacy and Bank organisations. HR leads register their organisation." },
      {
        q: "How does my booking count for my organisation?",
        a: `Book on this website and type your organisation's name in "Organisation or team". If you booked on BookMyShow, send your booking ID and organisation name on WhatsApp to ${site.whatsappDisplay}. Bookings count until ${challengeCutoff}, and winners are announced on stage on race day, 14 March 2027.`,
      },
      { q: "Can my school or college take part?", a: "Yes. Stallion for Schools & Colleges brings an animal care and wildlife workshop to your campus. Register on the Schools & Colleges page." },
      { q: "Can I volunteer?", a: "Yes. Join the Stable Squad, our volunteer crew, with the form on the Stable Squad page." },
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

/** Workshop counts, so every mention stays right when sessions change. */
export const workshopCount = {
  total: workshops.length,
  before: workshops.filter((w) => w.phase === "before").length,
  after: workshops.filter((w) => w.phase === "after").length,
};

/** A small number in words, for sentences ("Fourteen free sessions"). */
export const numberWord = (n: number) =>
  ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"][n] ?? String(n);

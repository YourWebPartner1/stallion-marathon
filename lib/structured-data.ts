import {
  booking,
  dates,
  faqs,
  officialDistancePrices,
  signaturePackages,
  site,
  studPackages,
  tiers,
  venue,
} from "@/lib/content";
import { publicWorkshops } from "@/lib/book-slots";

/**
 * Event structured data (schema.org JSON-LD) for search engines, as the content
 * document asks: name, dates, venue and price for both events. The Official Run
 * has no offers yet because its prices are still to be announced; add them here
 * once they are final.
 */

const organizer = { "@type": "Organization", name: site.organiser, legalName: site.legalName, telephone: `+91${site.phone}`, url: site.url };
const bookOn = (path: string) => booking.websiteUrl ?? `${site.url}${path}`;

/** Home > page, for the line above the title in search results. */
export const breadcrumbs = (...trail: [name: string, path: string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"] as const, ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${site.url}${path === "/" ? "" : path}` })),
});

export const virtualRunEvent = {
  "@context": "https://schema.org",
  "@type": "Event",
  name: "Stallion Virtual Run",
  url: `${site.url}/virtual-run`,
  image: `${site.url}/opengraph-image.png`,
  description:
    "Run your chosen distance, anywhere, at your own pace, between 1 and 7 February 2027.",
  startDate: dates.virtualStart,
  ...(dates.virtualClose ? { endDate: dates.virtualClose } : {}),
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
  location: { "@type": "VirtualLocation", name: "Anywhere you can run" },
  organizer,
  offers: tiers.map((t) => ({
    "@type": "Offer",
    name: `${t.name}, ${t.distance}`,
    price: t.price,
    priceCurrency: "INR",
    availability: "https://schema.org/InStock",
    url: bookOn("/book/virtual-run"),
  })),
};

export const officialRunEvent = {
  "@context": "https://schema.org",
  "@type": "SportsEvent",
  name: site.fullName,
  url: `${site.url}/official-run`,
  image: `${site.url}/opengraph-image.png`,
  description: "Hyderabad's race day starts behind a Stallion. A big running event for all of Hyderabad, at Gachibowli Stadium.",
  startDate: dates.raceDay.slice(0, 10),
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: {
    "@type": "Place",
    name: venue.fullName,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Gachibowli Sports Complex",
      addressLocality: "Hyderabad",
      addressRegion: "Telangana",
      addressCountry: "IN",
    },
  },
  organizer,
  offers: [
    ...studPackages.map((p) => ({
      "@type": "Offer",
      name: `Stud ${p.distance} (Kids under 12)`,
      price: p.price,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: bookOn("/book/marathon"),
    })),
    ...officialDistancePrices.flatMap((d) =>
      (["basic", "standard", "premium"] as const).filter((tier) => d[tier] !== null).map((tier) => ({
        "@type": "Offer",
        name: `${d.distance} ${tier[0].toUpperCase()}${tier.slice(1)}`,
        price: d[tier],
        priceCurrency: "INR",
        availability: "https://schema.org/InStock",
        url: bookOn("/book/marathon"),
      })),
    ),
    ...signaturePackages.map((p) => ({
      "@type": "Offer",
      name: `${p.name} Package`,
      price: p.price,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: bookOn("/book/marathon"),
    })),
  ],
};

/** The organiser, on every page. */
export const organization = {
  "@context": "https://schema.org",
  "@type": "SportsOrganization",
  "@id": `${site.url}/#organization`,
  name: site.name,
  url: site.url,
  logo: `${site.url}/icon.png`,
  telephone: `+91${site.phone}`,
  ...(site.email ? { email: site.email } : {}),
  areaServed: { "@type": "City", name: "Hyderabad" },
};

/** The website itself, on every page. */
export const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  name: site.fullName,
  url: site.url,
  inLanguage: "en-IN",
  publisher: { "@id": `${site.url}/#organization` },
};

const eventBase = { "@context": "https://schema.org", "@type": "Event", image: `${site.url}/opengraph-image.png`, eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", organizer };

/** The snake and reptile week. The March workshops join once their place is known: Google needs a place. */
export const workshopsEvent = {
  ...eventBase,
  name: "Snake and Reptile Workshops, Hyderabad",
  url: `${site.url}/book/workshops`,
  description: `Snake Awareness Programme and Reptile Interaction by ${publicWorkshops.febBy}, ${publicWorkshops.dates}. Open to everyone.`,
  startDate: dates.virtualStart.slice(0, 10),
  endDate: dates.virtualClose!.slice(0, 10),
  location: { "@type": "Place", name: "Lemerian Workin Café", address: { "@type": "PostalAddress", addressLocality: "Hyderabad", addressRegion: "Telangana", addressCountry: "IN" } },
  offers: { "@type": "Offer", name: "One workshop", price: publicWorkshops.first, priceCurrency: "INR", availability: "https://schema.org/InStock", url: `${site.url}/book/workshops` },
};

/** The adoption drive, after the race at the same stadium. */
export const adoptionEvent = {
  ...eventBase,
  name: "Pet Adoption Drive",
  url: `${site.url}/book/adoption-drive`,
  description: "Meet pets who are looking for a home, with our partner NGOs, after Stallion Marathon.",
  startDate: `${dates.raceDay.slice(0, 10)}T16:00:00+05:30`,
  location: officialRunEvent.location,
};

/** The FAQ page's questions and answers. */
export const faqPage = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.flatMap((g) =>
    g.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  ),
};

/** Serialises JSON-LD safely for a <script> tag. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

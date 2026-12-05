import { FeaturedChapters } from "@/components/featured-chapters";
import { StatTable } from "@/components/stat-table";
import { bookHref, workshopCount, hasBookMyShow } from "@/lib/content";

/** Both chapters side by side (moved from the home page to Runners, change brief 30 November 2026). */
export function Chapters() {
  return (
    <FeaturedChapters
      title="Two chapters. One season."
      statement={["Run from wherever you are.", "Then come and run behind him."]}
      count="7"
      caption="distances, 5 km to 50 km"
      action={{ label: "Book your run", href: bookHref }}
      chapters={[
        {
          label: "Part one",
          mark: "I",
          title: "Virtual Run, Republic Day Edition",
          lead: "Run from wherever you are.",
          rows: [
            { k: "When", v: "19 to 26 January 2027; winners named on Republic Day, 26 January" },
            { k: "Where", v: "Anywhere in India" },
            { k: "Distances", v: "5 to 50 km" },
            { k: "From", v: "₹599, with a medal and goodie bag shipped home and free workshops" },
            { k: "Winners", v: "The fastest virtual runners win a premium Race Day place" },
          ],
          cta: "Book Chapter I",
          href: bookHref,
        },
        {
          label: "Part two",
          mark: "II",
          title: "Race Day",
          lead: "Then come and run behind him.",
          rows: [
            { k: "When", v: "Sunday 14 March 2027" },
            { k: "Where", v: "Gachibowli Stadium, Hyderabad. Led by a stallion. Up to 30,000 runners" },
            { k: "Distances", v: "1–3 km Stud (Kids under 12), 5, 8, 10, 12, 15 and 21 km" },
            { k: "From", v: "₹455 (Stud) · ₹799 (5–21 km) · Signature & VIP up to ₹50,000" },
            { k: "Tiers", v: "Basic, Standard, Premium, Clydesdale, Mustang & Black Stallion VIP" },
          ],
          cta: "See race day packages",
          href: "/official-run#packages",
        },
      ]}
      footnote={hasBookMyShow ? "Book here or on BookMyShow, same price." : undefined}
    />
  );
}

/** The movable number cards (moved from the home page to Runners). */
export function Numbers() {
  return (
    <StatTable
      word="Run"
      hint="Pick up a card and move it around"
      centre={{ title: "Race day", value: "14.03", sub: "2027", caption: "Gachibowli Stadium, Hyderabad" }}
      stats={[
        { title: "Runners", value: "30,000", sub: "Up to 30,000 runners on race day" },
        { title: "Distances", value: "7", sub: "5 km to 50 km" },
        { title: "Virtual from", value: "₹599", sub: "Medal shipped home" },
        { title: "Workshops", value: String(workshopCount.total), sub: "Free", caption: `${workshopCount.before} before · ${workshopCount.after} after` },
        { title: "HR prize", value: "₹50K", sub: "Sector Challenges" },
        { title: "Given back", value: "NGOs", sub: "A portion of our profits" },
        { title: "Virtual start", value: "19.01", sub: "2027", caption: "Run from anywhere" },
        { title: "Chapters", value: "2", sub: "One season" },
      ]}
    />
  );
}

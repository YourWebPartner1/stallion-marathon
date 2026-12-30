import type { Metadata } from "next";
import Link from "next/link";
import { PackageCards } from "@/components/package-cards";
import { RunFinder } from "@/components/run-finder";
import { fromPrice, priceNote } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/categories" },
  title: "Categories and Packages",
  description: `Every Stallion Marathon package and what it includes: the Virtual Run, 1–7 February 2027, from ${fromPrice.virtual}, and Race Day, 14 March 2027, from ${fromPrice.kids}.`,
};

const steps = ["Choose your package", "Add your name, phone and email", "Check the total and pay"];

const more = [
  { href: "/virtual-run", title: "How the Virtual Run works", body: "Dates, proof of your run and delivery" },
  { href: "/official-run", title: "About Race Day", body: "Venue, distances and the Stallion start" },
  { href: "/prizes", title: "Prizes", body: "Race Day: first, second and third in every distance" },
  { href: "/faq", title: "Questions", body: "Booking, refunds, medals and more" },
];

/**
 * Categories (Maya's change document, 20 December 2026): where every Book Now lands. The
 * packages come first, so they are on screen straight away; "Not sure? Pick my run" pops up over
 * them (Maya, 30 December 2026).
 */
export default function CategoriesPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section id="packages" aria-labelledby="categories-title" className="px-[max(20px,2.78vw)] pb-16 pt-[124px] sm:pt-[132px]">
        <div className="mb-8 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <h1 id="categories-title" className="display m-0 text-[clamp(40px,4vw,68px)] leading-none tracking-[-0.02em]">
              Choose your package
            </h1>
            <RunFinder />
          </div>
          <ol className="m-0 flex list-none flex-col gap-x-7 gap-y-2 p-0 text-base sm:flex-row sm:flex-wrap">
            {steps.map((s, i) => (
              <li key={s} className="flex items-center gap-2.5">
                <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[#3b1f8e] text-sm font-bold text-[#f8f3fe]">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <PackageCards />
        <p className="m-0 mt-6 text-base text-ink/75">{priceNote} No account needed. Tickets are non-refundable.</p>
      </section>

      <section aria-label="More about the runs" className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-10">
        <ul className="m-0 grid list-none gap-px border border-[#3b1f8e]/30 bg-[#3b1f8e]/30 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {more.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex h-full flex-col gap-1 bg-navy p-5 transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe]">
                <span className="text-xl font-bold leading-tight">{l.title}</span>
                <span className="text-base">{l.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

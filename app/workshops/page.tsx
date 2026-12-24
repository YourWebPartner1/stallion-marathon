import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { PawMemories } from "@/components/paw-memories";
import { WorkshopPhotos } from "@/components/workshop-photos";
import { publicWorkshops } from "@/lib/book-slots";
import { numberWord, workshopCount, workshops } from "@/lib/content";
import { ADD_ON_PRICE } from "@/lib/package-logic";

export const metadata: Metadata = {
  alternates: { canonical: "/workshops" },
  title: { absolute: "Running and Wellbeing Workshops in Hyderabad | Stallion Marathon" },
  description: `${numberWord(workshopCount.total)} workshops on running, health, wildlife and work skills. Add them when you book your marathon package.`,
};

const h2 = "display m-0 text-[clamp(30px,2.8vw,48px)] leading-[1.05] tracking-[-0.02em]";

const publicList = [
  { dates: publicWorkshops.natureDates, items: publicWorkshops.slots.map((s) => `${s.title}, ${s.time}`) },
  { dates: publicWorkshops.dates, items: [...publicWorkshops.febTopics, publicWorkshops.paw] },
];

/** Workshops (Maya, 25 December 2026: "Lots of writing, too boring": a plain list, chosen while booking a package). */
export default function WorkshopsPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-14 pt-[124px] sm:pt-[140px]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <div className="flex flex-col gap-3">
            <h1 className="display m-0 text-[clamp(48px,6vw,96px)] leading-none tracking-[-0.02em]">Workshops</h1>
            <p className="m-0 max-w-2xl text-[clamp(18px,1.4vw,22px)] leading-[1.45]">
              Add them when you book your marathon package. Each extra one is ₹{ADD_ON_PRICE} + GST.
            </p>
          </div>
          <ButtonLink href="/book/marathon" size="large" className="max-sm:w-full">
            Book with workshops
          </ButtonLink>
        </div>
        <ol className="m-0 mt-9 list-none columns-1 gap-x-10 border-t border-ink p-0 sm:columns-2 lg:columns-3">
          {workshops.map((w, i) => (
            <li key={w.id} className="flex break-inside-avoid items-baseline gap-4 border-b border-ink/20 py-3 text-[clamp(18px,1.35vw,22px)] leading-[1.25]">
              <span aria-hidden className="w-7 shrink-0 text-base tabular-nums text-[#3b1f8e]">{String(i + 1).padStart(2, "0")}</span>
              {w.title}
            </li>
          ))}
        </ol>
      </section>

      <section id="public" aria-labelledby="public-workshops-title" className="scroll-mt-28 px-[max(20px,2.78vw)] pb-14">
        <div className="grid gap-x-10 gap-y-6 bg-[#3b1f8e] p-6 text-[#f8f3fe] sm:p-9 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-4 lg:col-span-5">
            <h2 id="public-workshops-title" className={h2}>Not running the marathon?</h2>
            <p className="m-0 text-lg leading-[1.4]">
              {publicWorkshops.price} for the first workshop.
              <br />
              {publicWorkshops.extraPrice} for each extra one.
            </p>
            <ButtonLink href="/book/workshops" className="max-sm:w-full">Reserve my seat</ButtonLink>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
            {publicList.map((g) => (
              <div key={g.dates}>
                <h3 className="m-0 mb-2 text-xl font-bold text-[#f2b705]">{g.dates}</h3>
                <ul className="m-0 list-none border-t border-[#f8f3fe]/30 p-0">
                  {g.items.map((t) => (
                    <li key={t} className="border-b border-[#f8f3fe]/30 py-2.5 text-lg leading-[1.3]">{t}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <WorkshopPhotos />

      <PawMemories short />
    </div>
  );
}

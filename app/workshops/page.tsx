import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import Image from "next/image";
import { ButtonLink } from "@/components/button-link";
import { WalkPhotos, WorkshopPhotos } from "@/components/workshop-photos";
import { bookable, dayAndTime, NOT_OPEN, publicWorkshops } from "@/lib/book-slots";
import { numberWord, workshopCount, workshopGroups } from "@/lib/content";
import { heldWorkshops } from "@/lib/package-logic";
import { ADD_ON_PRICE } from "@/lib/package-logic";

export const metadata: Metadata = {
  alternates: { canonical: "/workshops" },
  title: { absolute: "Running and Wellbeing Workshops in Hyderabad | Stallion Marathon" },
  description: `${numberWord(workshopCount.total)} workshops on running, health, wildlife and work skills. Add them when you book your Marathon package.`,
};

const h2 = "display m-0 text-[clamp(30px,2.8vw,48px)] leading-[1.05] tracking-[-0.02em]";

/**
 * Workshops. Maya, 30 December 2026: easy to understand, very little to read. One question first (are you
 * running?), each answer with its price and button, then the list by subject.
 */
export default function WorkshopsPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <Seo trail={[["Workshops", "/workshops"]]} />
      <section className="px-[max(20px,2.78vw)] pb-14 pt-[124px] sm:pt-[140px]">
        <h1 className="display m-0 text-[clamp(48px,6vw,96px)] leading-none tracking-[-0.02em]">Workshops</h1>
        <p className="m-0 mt-3 text-[clamp(20px,1.6vw,26px)] leading-[1.35]">Are you running the Marathon?</p>
        <div className="mt-6 grid grid-cols-1 gap-5">
          <div className="flex flex-col items-start gap-4 border-2 border-[#3b1f8e] bg-white p-6 text-[#1e1146] max-[359px]:px-3 sm:p-8 lg:grid lg:grid-cols-[1fr_1.4fr_auto] lg:items-center lg:gap-x-10">
            <h2 className={h2}>Yes, I’m running</h2>
            <p className="m-0 text-xl leading-[1.45]">
              Add workshops when you book your run.
              <br />
              <strong className="font-bold">₹{ADD_ON_PRICE} + GST each.</strong> Many packages include a free one.
            </p>
            <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 max-lg:pt-2">
              <ButtonLink href="/book/marathon" size="large" className="max-sm:w-full">Book with workshops</ButtonLink>
              <a href="#list" className="inline-flex min-h-11 items-center text-lg font-semibold underline underline-offset-4">See all {workshopCount.total}</a>
            </div>
          </div>
          <div id="public" className="grid scroll-mt-28 bg-[#3b1f8e] text-[#f8f3fe] lg:grid-cols-2">
            {/* Maya's own picture for this (31 December 2026), whole: her 8K JPG made 1920 wide. */}
            <Image src="/workshops/non-participants.webp" alt="Workshops for non-participants, 1 to 7 February 2027. Three people sit with a tortoise, a snake and a white bird." width={1920} height={1080} sizes="(max-width: 1023px) 100vw, 50vw" preload className="block h-auto w-full self-center" />
            <div className="flex flex-col items-start gap-4 p-6 sm:p-8">
            <h2 className={h2}>No, just a workshop</h2>
            <div>
              <p className="m-0 text-xl font-bold text-[#f2b705]">{publicWorkshops.dates}</p>
              <ul className="m-0 mt-1 list-none p-0 text-xl leading-[1.5]">
                {publicWorkshops.all.filter((w) => !w.day).map((w) => (
                  <li key={w.title}>{w.title}</li>
                ))}
              </ul>
              <p className="m-0 mt-3 text-xl font-bold text-[#f2b705]">{publicWorkshops.marchDates}</p>
              <ul className="m-0 mt-1 list-none p-0 text-xl leading-[1.35]">
                {publicWorkshops.all.filter((w) => w.day).map((w) => (
                  <li key={w.title} className="mb-1.5">
                    {w.title}
                    <span className="block text-base text-[#f8f3fe]/80">{dayAndTime(w)}{!bookable(w) && `. ${NOT_OPEN}.`}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="m-0 text-xl leading-[1.45]">
              <strong className="font-bold">{publicWorkshops.price}.</strong> Each extra one {publicWorkshops.extraPrice}.
            </p>
            <div className="mt-auto flex w-full pt-2">
              <ButtonLink href="/book/workshops" size="large" className="max-sm:w-full">Reserve my seat</ButtonLink>
            </div>
            </div>
          </div>
        </div>
      </section>

      <section id="list" aria-labelledby="list-title" className="scroll-mt-28 px-[max(20px,2.78vw)] pb-14">
        <h2 id="list-title" className={h2}>Workshops for runners</h2>
        <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {workshopGroups.map((g) => (
            <div key={g.title}>
              <h3 className="m-0 border-b-2 border-[#3b1f8e] pb-2 text-xl font-bold text-[#3b1f8e]">{g.title}</h3>
              <ul className="m-0 list-none p-0">
                {g.items.map((w) => (
                  <li key={w.id} className="border-b border-ink/20 py-3 text-lg leading-[1.3]">
                    {w.title}
                    {(w.when || heldWorkshops().includes(w.title)) && <span className="block text-base text-ink/70">{[w.when, heldWorkshops().includes(w.title) && NOT_OPEN].filter(Boolean).join(". ")}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <WorkshopPhotos />

      <WalkPhotos />

    </div>
  );
}

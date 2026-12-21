import { Hero } from "@/components/hero";
import { StartLineVideo } from "@/components/start-line-video";
import { GivingPie } from "@/components/giving-pie";
import { NgoPartners } from "@/components/ngo-partners";
import { Roll } from "@/components/roll";
import Link from "next/link";
import { ClosingCta } from "@/components/closing-cta";
import { HeroCountdown } from "@/components/live-countdown";
import { BookingCount } from "@/components/booking-count";
import { PackagesPreview } from "@/components/package-cards";
import { bookHref } from "@/lib/content";
import { ChessKnight } from "@/components/chess-knight";

/**
 * Home (Maya's change document, 20 December 2026): the animated hero, the key dates and a
 * short view of the packages, then the start-line film and the causes.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <KeyDates />
      <Packages />
      <StartLine />
      <GivingBackStrip />
      <ClosingCta />
    </>
  );
}

const keyDates = [
  { title: "Virtual Run", date: "1–7 February 2027", where: "Run anywhere in India, on any day of that week.", href: "/virtual-run", link: "How it works" },
  { title: "Race Day", date: "14 March 2027", where: "Gachibowli Stadium, Hyderabad. The stallion leads the start.", href: "/official-run", link: "See the race" },
];

function KeyDates() {
  return (
    <section aria-labelledby="dates-title" className="bg-[#1e1146] px-[max(20px,2.78vw)] py-[max(48px,4.5vw)] text-[#f8f3fe]">
      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        <h2 id="dates-title" className="sr-only">
          Key dates
        </h2>
        {keyDates.map((d) => (
          <div key={d.title} className="flex flex-col gap-2 border border-[#f2b705]/50 p-6 lg:col-span-4">
            <h3 className="m-0 text-xl font-bold text-[#f2b705]">{d.title}</h3>
            <p className="display m-0 text-[clamp(32px,2.6vw,46px)] leading-[1.05] tracking-[-0.02em]">{d.date}</p>
            <p className="m-0 flex-1 text-lg leading-[1.4]">{d.where}</p>
            <Link href={d.href} className="group inline-flex min-h-11 w-fit items-center text-lg underline decoration-[#f2b705] underline-offset-4">
              <Roll text={d.link} under="text-[#f2b705]" />
            </Link>
          </div>
        ))}
        <div className="flex flex-col justify-center gap-3 lg:col-span-4">
          <HeroCountdown />
          <BookingCount />
        </div>
      </div>
    </section>
  );
}

function Packages() {
  return (
    <section aria-labelledby="packages-title" className="theme-light bg-navy px-[max(20px,2.78vw)] py-[max(56px,5vw)] text-ink">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="packages-title" className="display m-0 text-[clamp(36px,3.6vw,64px)] leading-none tracking-[-0.02em]">
          Choose your package
        </h2>
        <Link href={bookHref} className="group inline-flex min-h-11 items-center text-xl underline decoration-gold underline-offset-4">
          <Roll text="See all packages" under="text-gold" />
        </Link>
      </div>
      <PackagesPreview />
    </section>
  );
}

/** The start-line film, with the line on how a stallion takes the lead cyclist's place. */
function StartLine() {
  return (
    <section
      aria-labelledby="start-line-title"
      className="theme-light relative -mt-px bg-navy px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] text-ink"
    >
      <div className="grid items-center gap-x-6 gap-y-12 border-t border-ink pt-[max(64px,5.87vw)] lg:grid-cols-12">
        <div className="theme-dark lg:col-span-7">
          <StartLineVideo />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-5 lg:col-start-8">
          <span aria-hidden className="flex w-[clamp(140px,15.5vw,220px)] items-center gap-3">
            <span className="h-px flex-1 bg-gold/40" />
            <ChessKnight className="text-[22px] text-gold" />
            <span className="h-px flex-1 bg-gold/40" />
          </span>
          <p className="label m-0 text-gold">Fig. 01 · The start</p>
          <h2 id="start-line-title" className="display m-0 text-[clamp(40px,3.99vw,76px)] leading-none tracking-[-0.02em]">
            Where a cyclist usually leads, a stallion runs.
          </h2>
          <p className="display m-0 text-[clamp(22px,1.57vw,30px)] leading-[1.25] text-ink/80">
            At most marathons, a lead cyclist shows the runners the way. In Hyderabad, on 14 March, a stallion will. He
            sets the pace for the first stretch, and thousands follow his hoofbeats out of Gachibowli Stadium.
          </p>
          <Link href="/official-run" className="group inline-flex w-fit items-baseline gap-2 text-xl leading-[1.2] tracking-[-0.01em]">
            <Roll text="See the race" under="text-gold" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** The giving-back strip: a navy band with the animated pie of profits and the NGO partners. */
function GivingBackStrip() {
  return (
    <section aria-labelledby="giving-strip" className="relative overflow-hidden bg-[#3b1f8e] px-[max(20px,2.78vw)] py-[max(64px,5.87vw)] text-[#f8f3fe]">
      <div className="grid items-center gap-x-6 gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <GivingPie className="max-w-[640px]" />
        </div>
        <div className="flex flex-col gap-6 lg:col-span-6 lg:col-start-7">
          <p className="label m-0 text-[#f2b705]">Giving back</p>
          <h2 id="giving-strip" className="display m-0 text-balance text-[clamp(32px,3.36vw,64px)] leading-[1.05] tracking-[-0.02em]">
            <span className="block">Your feet carry you.</span>
            <span className="block text-[#f2b705]">Your entry carries them.</span>
          </h2>
          <p className="m-0 max-w-xl text-lg leading-[1.45] text-[#f8f3fe]/80">
            A portion of Stallion&rsquo;s profits goes to animal care, children&rsquo;s schooling and the NGOs who do this work
            every day. Every booking, every kilometre.
          </p>
          <Link href="/ngos" className="group inline-flex w-fit items-baseline gap-2 text-xl leading-[1.2] tracking-[-0.01em]">
            <Roll text="Meet the participating NGOs" under="text-[#f2b705]" />
          </Link>
        </div>
      </div>
      <NgoPartners className="mt-[max(56px,5vw)]" />
    </section>
  );
}

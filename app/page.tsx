import { HeroStage } from "@/components/hero";
import { StartLineVideo } from "@/components/start-line-video";
import { GivingPie } from "@/components/giving-pie";
import { NgoPartners } from "@/components/ngo-partners";
import { Roll } from "@/components/roll";
import Link from "next/link";
import { ClosingCta } from "@/components/closing-cta";
import { HeroCountdown } from "@/components/live-countdown";
import { ButtonLink } from "@/components/ui";
import { AudienceButtons } from "@/components/audience";
import { BookingCount } from "@/components/booking-count";
import { bookHref } from "@/lib/content";
import { ChessKnight } from "@/components/chess-knight";

/**
 * Home (Maya's change brief, 30 November 2026): only the shared basics. What the
 * event is, why, when, the countdown and the four audience buttons, then the
 * start-line film and Giving Back. Everything for one audience lives on that
 * audience's own page.
 */
export default function Home() {
  return (
    <>
      <Hero />
      <StartLine />
      <GivingBackStrip />
      <ClosingCta />
    </>
  );
}

const keyFacts = [
  { k: "Race day", v: "14 March 2027, Gachibowli Stadium, Hyderabad" },
  { k: "Virtual run", v: "19–26 January 2027, open across India" },
  { k: "Purpose", v: "A portion of profits goes to animal care and NGO partners" },
];

function Hero() {
  return (
    <section aria-label="Hero" className="relative overflow-hidden bg-[linear-gradient(180deg,#ab71e3_0%,#9a62dc_22%,#6439bd_46%,#3b1f8e_100%)]">
      <HeroStage
        eyebrow="Hyderabad · Chapter I · 2027"
        title="The first marathon led by a stallion."
        wordmark="Stallion"
        subWordmark="Marathon"
        signature="How’s your horsepower?"
        // Maya (5 December 2026): no horse artwork in the hero.
        art={null}
        countdown={<HeroCountdown />}
        intro={
          <>
            <p className="m-0 max-w-2xl text-[clamp(18px,1.3vw,22px)] leading-[1.45] text-ink">
              Every race has a leader. Ours has a mane. Run the virtual edition from anywhere in India this January, then race
              behind him at Gachibowli Stadium on 14 March 2027.
            </p>
            <dl className="m-0 grid gap-px border border-[#f8f3fe]/25 bg-[#f8f3fe]/25 sm:grid-cols-3">
              {keyFacts.map((f) => (
                <div key={f.k} className="flex flex-col gap-1 bg-[#3b1f8e]/70 px-4 py-3">
                  <dt className="label text-[0.72rem] text-[#f2b705]">{f.k}</dt>
                  <dd className="m-0 text-base leading-[1.3] text-[#f8f3fe]">{f.v}</dd>
                </div>
              ))}
            </dl>
            <p className="m-0 text-[clamp(17px,1.2vw,20px)] font-semibold leading-[1.4] text-ink">
              Your fitness goal for a busy year: a date to train for, a medal at the finish, and a good cause in every kilometre.
            </p>
          </>
        }
        actions={
          <>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href={bookHref} size="large" className="max-sm:w-full">
                Book Your Run
              </ButtonLink>
              <p className="m-0 text-base text-ink">From ₹599 + GST</p>
            </div>
            <BookingCount />
          </>
        }
        audience={<AudienceButtons />}
      />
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
          <Link href="/giving-back" className="group inline-flex w-fit items-baseline gap-2 text-xl leading-[1.2] tracking-[-0.01em]">
            <Roll text="Giving Back" under="text-[#f2b705]" />
          </Link>
        </div>
      </div>
      <NgoPartners className="mt-[max(56px,5vw)]" />
    </section>
  );
}

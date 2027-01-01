import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import Link from "next/link";
import { ButtonLink } from "@/components/button-link";
import { GivingPie } from "@/components/giving-pie";
import { CountLedger, PageHeading } from "@/components/page-heading";
import { Roll } from "@/components/roll";
import { bookHref, causes, venue } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About Us: a Hyderabad Run for Animal Care",
  description: "What the Stallion Marathon is, and the causes it supports: animal care, nature and the animal cemetery.",
};

const PAINT = ["#f2b705", "#c99400", "#ab71e3", "#3b1f8e"];

/** About Us (Maya's change document, 20 December 2026): what the marathon is, and the causes it supports. */
export default function AboutPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <Seo trail={[["About Us", "/about"]]} />
      <section className="px-[max(20px,2.78vw)] pb-16 pt-[max(120px,9.44vw)]">
        <PageHeading
          title="About Us"
          statement={["The first Marathon", "led by a Stallion."]}
          aside={
            <CountLedger
              count="2"
              caption="runs, one season"
              rows={[
                { label: "Virtual Run", value: "1–7 February 2027" },
                { label: "Race Day", value: "14 March 2027" },
                { label: "Where", value: venue.name },
                { label: "Size", value: venue.size },
              ]}
            />
          }
        />
      </section>

      <section aria-labelledby="what-title" className="px-[max(20px,2.78vw)] py-10">
        <div className="grid gap-x-6 gap-y-8 border-y border-ink py-14 lg:grid-cols-12">
          <h2 id="what-title" className="display m-0 text-[clamp(32px,3.15vw,60px)] leading-[1.05] tracking-[-0.02em] lg:col-span-5">
            What the Stallion Marathon is
          </h2>
          <div className="flex flex-col gap-5 text-[clamp(18px,1.3vw,22px)] leading-[1.5] lg:col-span-7">
            <p className="m-0">
              At most Marathons, a lead cyclist shows the runners the way. Ours is led by a Stallion and his rider. He sets
              the pace for the first stretch, and the field follows him out of {venue.name}, Hyderabad.
            </p>
            <p className="m-0">
              There are two ways to take part. The Virtual Run lets you run your distance anywhere in India, from 1 to 7
              February 2027. Race Day brings everyone together in Hyderabad on {venue.date}.
            </p>
            <p className="m-0">
              Around the runs there are workshops on running, health and animal awareness, and a portion of our profits goes
              to the causes below.
            </p>
            <Link href="/official-run" className="group inline-flex w-fit items-baseline gap-2 text-xl underline decoration-gold underline-offset-4">
              <Roll text="See how Race Day works" under="text-gold" />
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="About giving back" className="px-[max(20px,2.78vw)] py-16">
        <div className="theme-dark grid items-center gap-x-6 gap-y-10 px-[clamp(20px,4vw,72px)] py-[clamp(40px,4.5vw,80px)] lg:grid-cols-12">
          <div className="lg:col-span-6">
            <GivingPie className="max-w-[640px]" />
          </div>
          <div className="flex flex-col gap-5 lg:col-span-5 lg:col-start-8">
            <p className="m-0 text-sm text-ink/70">Run for something</p>
            <p className="display m-0 text-[clamp(26px,2.31vw,44px)] leading-[1.2] tracking-[-0.01em]">
              A portion of Stallion&rsquo;s profits goes to animal care and the NGOs who do this work every
              day. Every booking, every kilometre.
            </p>
          </div>
        </div>
      </section>

      <section id="causes" aria-labelledby="dera-title" className="scroll-mt-24 px-[max(20px,2.78vw)] py-16">
        <div className="mb-10 grid gap-y-4 border-b border-ink pb-10 lg:grid-cols-12 lg:gap-x-6">
          <h2 id="dera-title" className="display m-0 text-[clamp(40px,3.99vw,76px)] leading-none tracking-[-0.02em] lg:col-span-7">
            Our causes
          </h2>
          <p className="m-0 self-end text-base leading-[1.3] text-ink/60 lg:col-span-5 lg:col-start-8 lg:text-right">
            What a portion of our profits supports, and who does the work.
          </p>
        </div>

        <ul className="m-0 grid list-none gap-px bg-[#3b1f8e] p-px md:grid-cols-3">
          {causes.map((p, i) => (
            <li
              key={p.id}
              id={p.id}
              className="group relative isolate flex scroll-mt-24 min-h-[clamp(420px,30vw,560px)] max-sm:min-h-0 flex-col overflow-hidden bg-navy p-6 text-ink transition-colors duration-[250ms] [transition-delay:120ms] [container-type:inline-size] hover:text-[#f2b705]"
            >
              {PAINT.map((color, j) => (
                <span
                  key={color}
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10 origin-top scale-y-0 transition-transform duration-[600ms] ease-[cubic-bezier(0.76,0,0.24,1)] [transition-delay:var(--out)] group-hover:scale-y-100 group-hover:[transition-delay:var(--in)]"
                  style={{ background: color, "--in": `${j * 70}ms`, "--out": `${(3 - j) * 70}ms` } as CSSProperties}
                />
              ))}
              <span className="label opacity-60 max-sm:hidden">Cause {String(i + 1).padStart(2, "0")}</span>
              <span aria-hidden className="caps grid flex-1 place-items-center text-[44cqw] leading-none max-sm:hidden">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="display m-0 text-[clamp(26px,2.1vw,40px)] leading-[1.05] tracking-[-0.015em]">{p.title}</h3>
              <span aria-hidden className="mt-4 block h-px w-10 bg-current opacity-60" />
              <p className="m-0 mt-4 text-sm leading-[1.45] opacity-75 max-sm:text-base">{p.body}</p>
              {p.partner && <p className="m-0 mt-3 text-sm leading-[1.35]">With {p.partner}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Book" className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-6">
        <ButtonLink href={bookHref} size="large" className="max-sm:w-full">
          Book Now
        </ButtonLink>
        <Link href="/ngos" className="group inline-flex min-h-11 items-center text-xl underline decoration-gold underline-offset-4">
          <Roll text="Meet the participating NGOs" under="text-gold" />
        </Link>
      </section>
    </div>
  );
}

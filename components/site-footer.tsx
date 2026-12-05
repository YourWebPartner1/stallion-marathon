"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { bookHref, givingLine, legalLinks, ngoPartners, site, social } from "@/lib/content";
import { ButtonLink } from "@/components/button-link";
import { FooterScene } from "@/components/footer-scene";
import { Crest } from "@/components/logo";
import { Roll } from "@/components/roll";

const ease = [0.16, 1, 0.3, 1] as const;

// Change brief (30 November 2026): the quick links, in Maya's order.
const quickLinks = [
  { href: "/", label: "Home" },
  { href: bookHref, label: "Book Your Run" },
  { href: "/virtual-run", label: "Virtual Run" },
  { href: "/runners", label: "Runners" },
  { href: "/corporate", label: "Companies" },
  { href: "/schools", label: "Schools" },
  { href: "/stable-squad", label: "Volunteers (Stable Squad)" },
  { href: "/faq", label: "FAQs" },
];

/**
 * Footer in the reference layout: a giant title rising letter by letter, a
 * gold tagline, four columns of links, a contact line, the engraved race-day scene at the bottom edge, which the
 * pointer brushes gold, and a small credits row.
 */
export function SiteFooter() {
  const ref = useRef<HTMLElement>(null);
  const title = "Take your mark";

  return (
    <footer
      ref={ref}
      className="relative flex flex-col gap-16 overflow-hidden bg-[#3b1f8e] px-[max(20px,2.78vw)] pb-[clamp(16px,1.39vw,20px)] pt-[max(96px,8.33vw)] text-[#f8f3fe] [container-type:inline-size]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-1/2 z-0 w-[74cqw] -translate-x-1/2 max-[760px]:[mask-image:linear-gradient(#000_88%,transparent)] max-[760px]:bottom-[174px] max-[760px]:w-[132cqw]"
      >
        <FooterScene area={ref} className="relative w-full" />
      </div>

      <div className="relative z-[1] flex flex-col items-start gap-6">
        <Link href="/" aria-label="Stallion Marathon, home" className="group">
          <Crest height={91} className="bg-[#f2b705] transition-colors group-hover:bg-[#f8f3fe]" />
        </Link>
        <motion.p
          className="caps m-0 whitespace-nowrap text-[clamp(56px,8.4vw,210px)] leading-[0.9] tracking-[-0.01em] max-[760px]:text-[clamp(44px,13vw,96px)]"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.6 }}
        >
          {/* Read as one phrase by screen readers; the letters below are only the animation. */}
          <span className="sr-only">{title}</span>
          {Array.from(title).map((ch, i) => (
            <span
              key={i}
              aria-hidden
              // Word gaps at a normal reading width; the condensed face makes a plain space too narrow.
              className={`inline-block overflow-hidden py-[0.14em] align-top -my-[0.14em] ${ch === " " ? "w-[0.3em]" : ""}`}
            >
              <motion.span
                className="inline-block"
                variants={{
                  hidden: { y: "110%" },
                  show: { y: "0%", transition: { duration: 1.1, ease, delay: i * 0.035 } },
                }}
              >
                {ch === " " ? " " : ch}
              </motion.span>
            </span>
          ))}
        </motion.p>
        {/* The document's one-line pitch; the tagline itself closes the homepage just above. */}
        <p className="display m-0 max-w-[24ch] text-[clamp(28px,2.31vw,44px)] leading-[1.1] tracking-[-0.02em] text-[#f2b705]">
          {site.pitch}
        </p>
      </div>

      <div className="relative z-[1] grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        <nav aria-label="Quick links" className="flex flex-col gap-3">
          <p className="label m-0 text-[#f2b705]">Quick links</p>
          <ul className="m-0 flex list-none flex-col p-0">
            {quickLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group inline-flex min-h-10 items-center text-[clamp(18px,1.25vw,22px)] font-light tracking-[-0.01em]">
                  <Roll text={l.label} under="text-[#f2b705]" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-3">
          <p className="label m-0 text-[#f2b705]">Contact</p>
          <a href={`tel:+91${site.phone}`} className="group display inline-flex min-h-11 items-center text-[clamp(26px,1.9vw,36px)] leading-[1.05] tracking-[-0.02em]">
            <Roll text={site.phoneDisplay} under="text-[#f2b705]" />
          </a>
          {site.email && (
            <a href={`mailto:${site.email}`} className="inline-flex min-h-11 items-center break-all text-lg text-[#f8f3fe]/85 underline underline-offset-4 hover:text-[#f2b705]">
              {site.email}
            </a>
          )}
          <p className="m-0 text-base leading-[1.4] text-[#f8f3fe]/70">
            Office address: {site.officeAddress}
            <br />
            Office hours: {site.officeHours}
          </p>
          {social.length > 0 && (
            <ul aria-label="Social media" className="m-0 mt-2 flex list-none flex-wrap gap-3 p-0">
              {social.map((x) => (
                <li key={x.href}>
                  <a
                    href={x.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${x.label} (opens in a new tab)`}
                    className="flex size-11 items-center justify-center border border-[#f8f3fe]/40 text-sm font-semibold hover:border-[#f2b705] hover:text-[#f2b705]"
                  >
                    {x.short}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <p className="label m-0 text-[#f2b705]">Giving back</p>
          <p className="display m-0 text-[clamp(22px,1.55vw,30px)] leading-[1.15] tracking-[-0.01em]">{givingLine}.</p>
          <p className="m-0 text-base text-[#f8f3fe]/70">NGO partners</p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-base text-[#f8f3fe]/85">
            {ngoPartners.map((n) => (
              <li key={n.name}>
                {n.url ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#f2b705]">
                    {n.name}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : (
                  n.name
                )}
              </li>
            ))}
          </ul>
          <Link href="/giving-back" className="group mt-1 inline-flex min-h-11 w-fit items-center text-lg underline decoration-[#f2b705] underline-offset-4">
            <Roll text="Giving Back" under="text-[#f2b705]" />
          </Link>
        </div>

        <div className="flex flex-col gap-3">
          <p className="label m-0 text-[#f2b705]">Legal</p>
          <ul className="m-0 flex list-none flex-col p-0">
            {legalLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="group inline-flex min-h-10 items-center text-[clamp(18px,1.25vw,22px)] font-light tracking-[-0.01em]">
                  <Roll text={l.label} under="text-[#f2b705]" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="m-0 mt-2 text-base leading-[1.4] text-[#f8f3fe]/70">
            Presented by <span className="text-[#f8f3fe]">{site.legalName}</span>
          </p>
          <ButtonLink href={bookHref} className="mt-4 w-fit max-sm:w-full">
            Book Your Run
          </ButtonLink>
        </div>
      </div>

      {/* Room for the artwork rising from the bottom edge. */}
      <div aria-hidden className="h-[max(40px,calc(37cqw-20px))] max-[760px]:h-[66cqw]" />

      <div className="relative z-[1] flex flex-wrap items-end justify-between gap-3 text-sm font-light text-[#f8f3fe]/60">
        <p className="m-0">© 2026 {site.legalName} All rights reserved.</p>
        <p className="m-0">
          A project by{" "}
          <a
            href="https://www.mayaverse.business/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center underline decoration-1 underline-offset-[3px] transition-colors hover:text-[#f2b705] min-[761px]:min-h-0"
          >
            MAYAVERSE
          </a>
        </p>
      </div>
    </footer>
  );
}

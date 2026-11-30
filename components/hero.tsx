"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { FitText } from "@/components/fit-text";
import { useIntroReady } from "@/lib/intro";
import dynamic from "next/dynamic";

// The 3D pieces (three.js, the largest script on the site) load after the hero is on screen,
// so phones show the page first. They are overlays, so nothing moves when they arrive.
const HeroPieces = dynamic(() => import("@/components/hero-pieces").then((m) => m.HeroPieces), { ssr: false });

type Art = { src: string; alt: string; width: number; height: number } | null;

const STRETCH = 1.37; // letters drawn 1.37× taller than the font's own proportions

/**
 * Homepage hero (Maya's change brief, 30 November 2026): a visitor must see what
 * the event is, why, when and what it does for them within 3 to 5 seconds,
 * without scrolling. So the first screen carries the one H1, the supporting
 * line, the key facts, the benefit, a big countdown, the booking button and the
 * four audience buttons. The artwork sits on the right (below on phones) and the
 * giant STALLION wordmark closes the hero as decoration.
 */
export function HeroStage({
  eyebrow,
  title,
  wordmark,
  subWordmark,
  intro,
  countdown,
  actions,
  audience,
  signature,
  art,
}: {
  eyebrow: string;
  /** The page's only H1. */
  title: string;
  /** Decorative giant word under the hero. */
  wordmark: string;
  /** Silver script line under the wordmark. */
  subWordmark: string;
  /** Paragraph, key facts and benefit line, under the H1. */
  intro: ReactNode;
  /** Big countdown: beside the text on wide screens, under it on phones. */
  countdown: ReactNode;
  /** Booking button. */
  actions: ReactNode;
  /** The four audience buttons: under the countdown on wide screens, under the booking button on phones. */
  audience: ReactNode;
  signature: string;
  art: Art;
}) {
  const introReady = useIntroReady();
  // Safety net: the hero always shows within 4 seconds, whatever happens to the opening animation.
  const [late, setLate] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setLate(true), 4000);
    return () => window.clearTimeout(t);
  }, []);
  const ready = introReady || late;
  // Plain CSS transitions, not the animation library: on some first visits its entrance never
  // started and the hero text stayed invisible. A class change always shows the text.
  const enter = (delay: number) => ({
    className: `hero-enter transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${ready ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`,
    style: { transitionDelay: `${delay}s` },
  });

  return (
    <div className="relative overflow-hidden pb-[clamp(32px,4vw,72px)] pt-[clamp(136px,10vw,168px)]">
      <div className="relative z-20 grid gap-x-6 gap-y-8 px-[max(20px,2.78vw)] lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          <div className={`flex flex-col gap-4 ${enter(0.05).className}`} style={enter(0.05).style}>
            <p className="m-0 text-[clamp(0.75rem,0.95vw,0.95rem)] uppercase tracking-[0.1475em] text-[#1e1146]">{eyebrow}</p>
            <h1 className="display m-0 text-balance text-[clamp(40px,4.1vw,80px)] leading-[0.98] tracking-[-0.02em] text-ink">
              {title}
            </h1>
            {intro}
          </div>
          {/* Phones and tablets: the countdown sits between the facts and the buttons. */}
          <div className={`lg:hidden ${enter(0.1).className}`} style={enter(0.1).style}>
            {countdown}
          </div>
          <div className={`flex flex-col gap-5 ${enter(0.15).className}`} style={enter(0.15).style}>
            {actions}
            <div className="lg:hidden">{audience}</div>
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <div className={`hidden flex-col gap-4 lg:flex ${enter(0.1).className}`} style={enter(0.1).style}>
            {countdown}
            {audience}
          </div>
          {art && (
            <figure className={`pointer-events-none m-0 ${enter(0.25).className}`} style={enter(0.25).style}>
              <Image
                src={art.src}
                alt={art.alt}
                width={art.width}
                height={art.height}
                priority
                sizes="(min-width: 1024px) 38vw, 92vw"
                className="mx-auto h-auto w-full max-w-[620px]"
              />
              <figcaption className="display mt-4 text-center text-[clamp(22px,1.9vw,36px)] italic leading-none text-gold">
                {signature}
              </figcaption>
            </figure>
          )}
        </div>
      </div>

      {/* The brand wordmark, kept as decoration under the hero (the H1 above carries the meaning).
          Maya (30 November 2026): a silver outline on STALLION, and "Marathon" in silver script beneath it. */}
      <div aria-hidden className="relative mt-[clamp(32px,4vw,72px)] px-5 sm:px-10">
        <p
          className="caps relative z-10 m-0 text-[22vw] text-ink"
          style={{ WebkitTextStroke: "clamp(2px, 0.32vw, 6px) #b4b9c7", paintOrder: "stroke fill" }}
        >
          <FitText immediate perLetter letterDelay={0.04} align="center" stretch={STRETCH} lines={[wordmark]} />
        </p>
        <p
          className={`relative z-10 m-0 -mt-[2vw] text-center leading-none ${enter(0.6).className}`}
          style={{ fontFamily: "var(--font-script), cursive", ...enter(0.6).style }}
        >
          <span className="inline-block bg-[linear-gradient(180deg,#ffffff_0%,#dfe2ea_35%,#a9aebd_70%,#e8eaf0_100%)] bg-clip-text px-[0.15em] pb-[0.12em] text-[clamp(56px,9vw,170px)] text-transparent [filter:drop-shadow(0_2px_6px_rgba(30,17,70,0.35))]">
            {subWordmark}
          </span>
        </p>
      </div>

      {/* 3D race pieces around the artwork: one layer behind it, one in front. */}
      <HeroPieces />
    </div>
  );
}

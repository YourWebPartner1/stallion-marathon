import type { CSSProperties } from "react";
import { HeroScene } from "@/components/hero-scene";
import { bookHref } from "@/lib/content";
import { ButtonLink } from "@/components/button-link";

// Plain CSS entrances (globals.css .enter-fade): they start with the first paint, so the text
// never waits for scripts. After that the headline, dates and button stay still.
const enter = (delay: number) => ({ "--d": `${delay}s`, "--from": "16px" }) as CSSProperties;

/**
 * The hero, in Maya's layout (20 December 2026): headline, dates, the running scene, then a
 * large centred Book Now, all on the first screen. The scene's height follows the screen's
 * (globals.css, .hs), so the button is always in view.
 */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-[linear-gradient(180deg,#2c1670_0%,#4a2ba3_45%,#6439bd_100%)] px-4 pb-5 pt-[106px] text-[#f8f3fe] sm:pb-6 sm:pt-[108px]"
    >
      <div className="relative z-20 text-center">
        <h1
          id="hero-title"
          className="display hero-enter enter-fade m-0 text-balance text-[clamp(31px,min(4.4vw,8.4svh),72px)] leading-[1.02] tracking-[-0.02em]"
          style={enter(0)}
        >
          The first marathon led by a stallion
        </h1>
        <p className="hero-enter enter-fade m-0 mt-2.5 text-[clamp(16px,1.5vw,23px)] font-semibold leading-[1.35] text-[#f2b705]" style={enter(0.06)}>
          <span className="block sm:inline-block">Virtual run 1–7 February 2027</span>
          <span aria-hidden className="hidden sm:inline">
            {" "}
            ·{" "}
          </span>{" "}
          <span className="block sm:inline-block">Race day 14 March 2027</span>
        </p>
      </div>
      <div className="relative z-10 mt-4">
        <HeroScene />
      </div>
      <div className="relative z-20 mt-7 flex justify-center">
        <ButtonLink href={bookHref} size="large" className="hero-book">
          Book Now
        </ButtonLink>
      </div>
    </section>
  );
}

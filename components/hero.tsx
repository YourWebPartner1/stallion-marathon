import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { HeroArt } from "@/components/hero-art";
import { bookHref } from "@/lib/content";

const d = (delay: number) => ({ "--d": `${delay}s` }) as CSSProperties;

/**
 * The hero: headline, then the group from Maya's round logo racing from left to right,
 * then the date, the booking button and the prize money. Words from the poster (December
 * 2026), all real text. Styles: globals.css, "Race hero". The entrances are plain CSS, so the
 * text never waits for scripts.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="ph">
      <HeroArt />
      <div className="ph-head">
        <p className="ph-ask display ph-in" style={d(0)}>
          How<span className="ph-apos">&rsquo;</span>s your <b>horse power?</b>
        </p>
        <h1 id="hero-title" className="ph-title ph-in" style={d(0.1)}>
          <span className="sr-only">Stallion Ultra Marathon: </span>A marathon led by a stallion
        </h1>
      </div>
      <div className="ph-stage">
        <Image
          src="/hero/pack.webp"
          alt="A rider on a galloping white stallion leads five runners, a white tiger, an elephant, a deer, an eagle and a tortoise, all racing the same way."
          width={1400}
          height={808}
          sizes="(max-width: 899px) 100vw, 60vw"
          priority
          className="ph-still"
        />
      </div>
      <div className="ph-bar">
        <p className="ph-fact ph-in" style={d(0.2)}>
          <b>14 March 2027</b>
          Gachibowli Stadium, Hyderabad
        </p>
        <div className="ph-cta ph-in" style={d(0.15)}>
          <Link href={bookHref} className="book-btn ph-btn">
            Reserve your spot
          </Link>
        </div>
        <p className="ph-fact ph-in" style={d(0.25)}>
          <b>Up to &#8377;20,00,000</b>
          Prize money &middot; 1 km &ndash; 50 km
        </p>
      </div>
      <div className="ph-foot">
        <p className="ph-run">Run. Grow. Reconnect.</p>
        <p>
          Connecting work efficiency to animal care. A national awareness movement, with workshops before &amp; after race day.
        </p>
      </div>
    </section>
  );
}

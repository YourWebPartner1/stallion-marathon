import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Montserrat, Oswald } from "next/font/google";
import { HeroArt } from "@/components/hero-art";
import { bookHref } from "@/lib/content";

// The poster's two typefaces, used only here.
const oswald = Oswald({ variable: "--font-poster", subsets: ["latin", "latin-ext"], weight: "700" });
const montserrat = Montserrat({ variable: "--font-poster-sans", subsets: ["latin"], weight: ["600", "700"] });

const d = (delay: number) => ({ "--d": `${delay}s` }) as CSSProperties;

/**
 * The hero, laid out like Maya's poster (December 2026): headline and lines on the left (the logo is only in the header), the artwork
 * on the right, the lime date band across, then the booking button. All the words are real text.
 * Styles: globals.css, "Poster hero". The entrances are plain CSS, so the text never waits for scripts.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className={`ph ${oswald.variable} ${montserrat.variable}`}>
      <div className="ph-stage">
        <Image
          src="/hero/poster-art.webp"
          alt="A rider on a galloping white Stallion leads two runners, a white tiger, an elephant, a deer, an eagle and a tortoise through a stadium at night."
          width={1122}
          height={1402}
          sizes="(max-width: 899px) 100vw, 50vw"
          priority
          className="ph-still"
        />
      </div>
      <div className="ph-head">
        <p className="ph-ask ph-in" style={d(0)}>
          How&rsquo;s your <b>horse power?</b>
        </p>
        <h1 id="hero-title" className="ph-title ph-in" style={d(0.12)}>
          <span className="sr-only">Stallion Ultra Marathon: </span>A Marathon led by a Stallion
        </h1>
      </div>
      <div className="ph-facts ph-in" style={d(0.3)}>
        <p className="ph-tag">
          <span>1 km &ndash; 50 km</span>
        </p>
      </div>
      <div className="ph-band" style={d(0.45)} />
      <HeroArt />
      <p className="ph-date ph-in" style={d(0.75)}>
        <span>14 March 2027</span>
        <i aria-hidden>{"//"}</i>
        <span className="ph-place">Gachibowli Stadium &bull; Hyderabad</span>
      </p>
      <div className="ph-foot">
        <p className="ph-why">Connecting work efficiency to animal care</p>
        <p className="ph-note">A national awareness movement &middot; Workshops before &amp; after race day</p>
      </div>
      <div className="ph-cta ph-in" style={d(0.54)}>
        <Link href={bookHref} className="book-btn ph-btn">
          <span>
            Reserve your spot
            <svg aria-hidden viewBox="0 0 34 24" width="34" height="24" fill="none" stroke="currentColor" strokeWidth="6">
              <path d="M3 2l10 10L3 22" />
              <path d="M18 2l10 10-10 10" />
            </svg>
          </span>
        </Link>
      </div>
    </section>
  );
}

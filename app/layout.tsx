import { Suspense } from "react";
import { ErrorListener } from "@/components/error-listener";
import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Hanken_Grotesk, IBM_Plex_Mono, Noto_Serif_Display, Pinyon_Script } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { CountdownBar } from "@/components/countdown-bar";
import { SiteFooter } from "@/components/site-footer";
import { Analytics } from "@/components/analytics";
import { GallopingHorse } from "@/components/galloping-horse";
import { MobileChatButton } from "@/components/mobile-chat-button";
import { IntroLoader } from "@/components/intro-loader";
import { MotionProvider } from "@/components/motion";
import { PageTransition } from "@/components/page-transition";
import { SmoothScroll } from "@/components/smooth-scroll";
import { site } from "@/lib/content";
import { jsonLd, organization, website } from "@/lib/structured-data";

// Bodoni Moda supplies the gold italic accents inside headings (Gambarino has no italic).
const display = Bodoni_Moda({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

// Condensed high-contrast serif for the giant titles (narrowed with its wdth axis in globals.css).
const caps = Noto_Serif_Display({
  variable: "--font-caps",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Classic grotesque for body text and the hero tagline.
const body = Hanken_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
});

const label = IBM_Plex_Mono({
  variable: "--font-label",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

// Copperplate script for the silver "Marathon" under the STALLION wordmark (Maya, 30 November 2026).
// Not preloaded: it sits below the first screen.
const script = Pinyon_Script({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  alternates: { canonical: "/" },
  applicationName: site.name,
  title: {
    default: "Stallion Marathon 2027 Hyderabad: How's Your Horsepower?",
    template: "%s | Stallion Marathon",
  },
  description:
    "Run 1 to 50 km at Gachibowli Stadium, Hyderabad, on 14 March 2027, in the race led by a Stallion. Or join the Virtual Run from anywhere in India, 1–7 February. Book now.",
  // The codes Google Search Console and Bing Webmaster Tools give to prove the site is ours.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || "PUZayg3mk3mSdO_bN7h4Vf0wfTz6RZFcM0SynD_R5xY",
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  keywords: [
    "Hyderabad Marathon 2027",
    "virtual run February 2027",
    "Gachibowli Marathon",
    "virtual Marathon India",
  ],
  // No title or description here: each page's own is used when its link is shared.
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: site.name,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#3b1f8e",
};

const GAMBARINO = "https://api.fontshare.com/v2/css?f[]=gambarino@400&display=swap";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${caps.variable} ${body.variable} ${label.variable} ${script.variable} h-full antialiased`}
    >
      <head>
        {/* Gambarino (Indian Type Foundry, free licence) for sentence-case headings and menu links. */}
        <link rel="preconnect" href="https://api.fontshare.com" crossOrigin="" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        {/* Added by script so it does not hold up the first paint (the intro covers the brief font swap). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var l=document.createElement("link");l.rel="stylesheet";l.href=${JSON.stringify(GAMBARINO)};document.head.appendChild(l)})()`,
          }}
        />
        <noscript>
          <link rel="stylesheet" href={GAMBARINO} />
        </noscript>
      </head>
      <body className="flex min-h-full flex-col">
        {/* One object, not a list: a script some Safari visitors have reads "@context" here and fails on a list. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@graph": [organization, website] }) }} />
        <ErrorListener />
        <SmoothScroll />
        <IntroLoader />
        <noscript>
          <style>{".intro{display:none}.hero-enter{opacity:1!important;translate:none!important}"}</style>
        </noscript>
        <MotionProvider>
          <a
            href="#main"
            className="label sr-only z-50 bg-gold px-4 py-3 text-on-gold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
          >
            Skip to content
          </a>
          <CountdownBar />
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <MobileChatButton />
          <Suspense fallback={null}>
            <GallopingHorse />
            <Analytics />
          </Suspense>
          <PageTransition />
        </MotionProvider>
      </body>
    </html>
  );
}

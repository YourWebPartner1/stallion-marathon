"use client";

import { useEffect, useRef, useState } from "react";
import { markIntroReady } from "@/lib/intro";
import { lenisRef } from "@/lib/lenis";

/**
 * Opening moment, once per page load: the Stallion logo races in from the left,
 * a light shine runs across it, then the sheet lifts away.
 *
 * Every movement is a CSS animation of transform or opacity, which the browser
 * runs apart from the page's own work, so loading can't make it stutter. This
 * script only tells the page when to begin its entrances and tidies up after.
 */
export function IntroLoader() {
  const ref = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    let cancelled = false;
    const timers: number[] = [];
    const finish = () => {
      if (cancelled) return;
      lenisRef.current?.start();
      markIntroReady();
      setGone(true);
    };
    const lift = el?.getAnimations().find((a) => (a as CSSAnimation).animationName === "intro-lift");
    // Reduced motion (nothing to play) or a tab in the background: straight to the page.
    if (!lift || document.hidden) {
      timers.push(window.setTimeout(finish, 0));
    } else {
      lenisRef.current?.stop();
      const delay = Number(lift.effect?.getComputedTiming().delay ?? 0);
      const left = Math.max(0, delay + 60 - Number(lift.currentTime ?? 0));
      timers.push(
        window.setTimeout(() => {
          lenisRef.current?.start();
          markIntroReady();
        }, left),
      );
      lift.finished.then(finish, finish);
      timers.push(window.setTimeout(finish, left + 1500));
    }
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      lenisRef.current?.start();
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={ref} aria-hidden className="intro">
      <div className="intro-logo">
        <picture>
          {/* Phones: the copy the menu bar already loads, so the logo needs no second download. Same address in globals.css, .intro-shine. */}
          <source media="(max-width: 639px)" srcSet="/_next/image?url=%2Fbrand%2Fstallion-logo.webp&w=640&q=75" />
          {/* eslint-disable-next-line @next/next/no-img-element -- must paint at once, before the page's scripts */}
          <img src="/brand/stallion-logo.webp" alt="" width={900} height={272} fetchPriority="high" decoding="sync" />
        </picture>
        <span className="intro-shine" />
      </div>
    </div>
  );
}

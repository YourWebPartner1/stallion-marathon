"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import { onIntroReady } from "@/lib/intro";

/** The moving layer over the hero's still picture (lib/hero-poster.ts). Without it, or with reduced motion, the picture stays still. */
export function HeroArt() {
  const host = useRef<HTMLDivElement>(null);
  // Asked for in the page itself, so they do not wait for the scripts; after everything the first view needs.
  for (const src of ["/hero/poster-layers.webp", "/hero/poster-plate.webp", "/hero/poster-parts.png"]) preload(src, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });

  useEffect(() => {
    const box = host.current;
    const root = box?.closest<HTMLElement>(".ph");
    const stage = root?.querySelector<HTMLElement>(".ph-stage");
    const band = root?.querySelector<HTMLElement>(".ph-band");
    if (!box || !root || !stage || !band || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    let live: Awaited<ReturnType<typeof import("@/lib/hero-poster").loadHeroPoster>> = null;
    let lifted = 0; // when the opening logo (or a page-change sheet) went up
    const begin = () => {
      // Arriving late, the still picture is already up: carry on from there instead of an opening.
      if (live && lifted) live.start(performance.now() - lifted > 1500);
    };
    let canvas: HTMLCanvasElement;
    let again: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    // A fresh canvas each time: a disposed one cannot be drawn on again.
    const make = () => {
      const mine = (canvas = document.createElement("canvas"));
      box.append(mine);
      // A busy graphics card can take the picture away: a lost canvas paints white, so drop it and try again.
      const onGone = () => {
        if (canvas !== mine) return;
        mine.remove();
        live?.dispose();
        live = null;
        clearTimeout(again);
        if (!gone && ++tries <= 3) again = setTimeout(make, 1000);
      };
      import("@/lib/hero-poster")
        .then(({ loadHeroPoster }) => (gone ? null : loadHeroPoster(root, mine, stage, band, onGone)))
        .then((l) => {
          if (gone || !mine.isConnected) return l?.dispose();
          live = l;
          begin();
        })
        .catch((e) => {
          mine.remove();
          console.warn("Hero animation not started:", e);
        });
    };
    make();
    const off = onIntroReady(() => {
      lifted = performance.now();
      begin();
    });
    return () => {
      gone = true;
      off();
      clearTimeout(again);
      live?.dispose();
      canvas.remove();
      root.removeAttribute("data-live");
    };
  }, []);

  return <div ref={host} aria-hidden className="ph-canvas" />;
}

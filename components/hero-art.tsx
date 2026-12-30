"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import { onIntroReady } from "@/lib/intro";

/** The moving layer over the hero's still picture (lib/hero-pack.ts). Without it the poster picture shows; with reduced motion it draws one still scene. */
export function HeroArt() {
  const host = useRef<HTMLDivElement>(null);
  // Asked for in the page itself, so it does not wait for the scripts; after everything the first view needs.
  preload("/hero/pack-layers.webp", { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });

  useEffect(() => {
    const box = host.current;
    const root = box?.closest<HTMLElement>(".ph");
    const stage = root?.querySelector<HTMLElement>(".ph-stage");
    if (!box || !root || !stage) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let live: Awaited<ReturnType<typeof import("@/lib/hero-pack").loadHeroPack>> = null;
    let lifted = 0; // when the opening logo (or a page-change sheet) went up
    const begin = () => {
      // Arriving late, the still picture is already up: carry on from there instead of an opening.
      if (!live || !lifted) return;
      if (calm) live.still();
      else live.start(performance.now() - lifted > 1500);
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
      import("@/lib/hero-pack")
        .then(({ loadHeroPack }) => (gone ? null : loadHeroPack(root, mine, stage, onGone)))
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

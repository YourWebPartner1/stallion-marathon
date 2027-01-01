"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { holdIntro, markIntroReady } from "@/lib/intro";
import { isPrivatePage } from "@/lib/analytics";

// The site's four curtain colours, each sheet arriving at its own tilt, navy last.
const SHEETS = [
  { color: "#f2b705", tilt: -8 },
  { color: "#c99400", tilt: 6 },
  { color: "#ab71e3", tilt: -4 },
  { color: "#3b1f8e", tilt: 2 },
];
const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
const COVER = { duration: 300, step: 28 };
const LIFT = { duration: 360, step: 24 };
// If the next page has not arrived by then (a stalled request), the browser opens it the ordinary way.
const PATIENCE = 3000;

/**
 * Page change: four coloured sheets sweep up over the page, the crest rises on
 * the last one, the new page loads underneath, and the sheets carry on up and
 * away. Plain navigation for reduced motion, new tabs, other sites and links
 * within the same page.
 */
export function PageTransition() {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const arrived = useRef<(() => void) | null>(null);
  const watchdog = useRef(0);

  // The new page is on screen: let the waiting transition finish.
  useEffect(() => {
    window.clearTimeout(watchdog.current);
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const sheets = [...el.querySelectorAll<HTMLElement>("[data-sheet]")];
    const mark = el.querySelector<HTMLElement>("[data-mark]");
    if (!mark) return;
    let busy = false;

    const run = async (href: string) => {
      busy = true;
      router.prefetch(href);
      el.style.display = "block";
      el.style.pointerEvents = "auto";

      const cover = sheets.map((s, i) =>
        s.animate(
          [{ transform: `translateY(118%) rotate(${SHEETS[i].tilt}deg)` }, { transform: "translateY(0) rotate(0deg)" }],
          { duration: COVER.duration, delay: i * COVER.step, easing: EASE, fill: "both" },
        ),
      );
      const rise = mark.animate(
        [
          { clipPath: "inset(100% 0 0 0)", transform: "translateY(14%)" },
          { clipPath: "inset(0 0 0 0)", transform: "translateY(0)" },
        ],
        { duration: 240, delay: 140, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "both" },
      );
      // The timer covers a browser that pauses animations: the link must still open.
      await Promise.race([Promise.all([...cover, rise].map((a) => a.finished)), new Promise((done) => window.setTimeout(done, 900))]);

      const there = new Promise<boolean>((done) => {
        arrived.current = () => done(true);
        window.setTimeout(() => done(false), PATIENCE);
      });
      holdIntro();
      router.push(href);
      if (!(await there)) {
        // Coming back with the Back button can restore this page as it was: uncover it.
        window.addEventListener("pageshow", (e) => {
          if (!e.persisted) return;
          [...cover, rise].forEach((a) => a.cancel());
          el.style.display = "none";
          el.style.pointerEvents = "none";
          markIntroReady();
          busy = false;
        }, { once: true });
        window.location.assign(href);
        return;
      }
      await new Promise((done) => window.setTimeout(done, 40));

      const lift = sheets.map((s, i) =>
        s.animate(
          [{ transform: "translateY(0) rotate(0deg)" }, { transform: `translateY(-118%) rotate(${-SHEETS[i].tilt}deg)` }],
          { duration: LIFT.duration, delay: (sheets.length - 1 - i) * LIFT.step, easing: EASE, fill: "both" },
        ),
      );
      // The new page's entrances start as the sheets leave.
      window.setTimeout(markIntroReady, 60);
      await Promise.all(lift.map((a) => a.finished));
      [...cover, rise, ...lift].forEach((a) => a.cancel());
      el.style.display = "none";
      el.style.pointerEvents = "none";
      busy = false;
    };

    // Runs before the link's own handler; a prevented click is left alone by it.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const raw = a.getAttribute("href");
      if (!raw || raw.startsWith("#")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
      if (url.pathname === location.pathname) return;
      // A person's own booking opens with a full load, so the visit counters on this page never see its address.
      if (url.search && isPrivatePage(url.pathname) && !url.pathname.startsWith("/admin")) {
        e.preventDefault();
        return window.location.assign(url.href);
      }
      const plain = () => {
        window.clearTimeout(watchdog.current);
        watchdog.current = window.setTimeout(() => window.location.assign(url.href), PATIENCE);
      };
      // Book Now goes straight to the packages, and a package straight to its form (Maya, 20 December 2026).
      if (/^\/(categories|book)$/.test(url.pathname) && a.classList.contains("book-btn")) return plain();
      // Old addresses that redirect keep the same motion; the path check above only skips this page.
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return plain();
      e.preventDefault();
      if (!busy) run(url.pathname + url.search + url.hash);
    };
    // Fetch the next page as soon as a link is pointed at or touched.
    const onPoint = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (a && a.origin === location.origin && a.pathname !== location.pathname && !a.target) {
        router.prefetch(a.pathname + a.search);
      }
    };
    document.addEventListener("pointerover", onPoint, { passive: true });
    document.addEventListener("touchstart", onPoint, { passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(watchdog.current);
      document.removeEventListener("pointerover", onPoint);
      document.removeEventListener("touchstart", onPoint);
      document.removeEventListener("click", onClick, true);
    };
  }, [router]);

  return (
    <div ref={root} aria-hidden className="pointer-events-none fixed inset-0 z-[95] hidden overflow-clip">
      {SHEETS.map((s, i) => (
        <div
          key={s.color}
          data-sheet
          className="absolute -inset-x-[12%] -inset-y-[19%] grid place-items-center will-change-transform"
          style={{ background: s.color, transform: `translateY(118%) rotate(${s.tilt}deg)` }}
        >
          {i === SHEETS.length - 1 && (
            <span data-mark className="block" style={{ clipPath: "inset(100% 0 0 0)" }}>
              <Logo height={120} className="w-[min(400px,80vw)]" />
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

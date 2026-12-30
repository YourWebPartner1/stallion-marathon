"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Pages where it would get in the way of a form or a bottom bar.
const HIDDEN_ON = ["/categories", "/prizes", "/book", "/booking", "/admin", "/check-in", "/my-run", "/schools"];
const SOUND_KEY = "sm-hoofbeats";
// The visitor's sound choice, kept in this browser.
const soundListeners = new Set<() => void>();
const soundOn = () => localStorage.getItem(SOUND_KEY) === "on";
const subscribeSound = (fn: () => void) => {
  soundListeners.add(fn);
  return () => soundListeners.delete(fn);
};

/** One soft hoof strike, made in the browser (no sound file). */
function hoof(ctx: AudioContext, at: number, loud: number) {
  const len = Math.floor(ctx.sampleRate * 0.07);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = loud;
  src.connect(lp).connect(g).connect(ctx.destination);
  src.start(at);
}

/**
 * Developer guide 7 (P3): a horse that gallops across the page as you scroll (since 30 December
 * 2026 the hero's own stallion and rider: scripts/little-stallion.mjs),
 * with a hoofbeat sound that is off until the visitor turns it on. With
 * "reduce motion" switched on, the horse stays still (it only moves with the page).
 */
export function GallopingHorse() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [moving, setMoving] = useState(false);
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => false);
  const ctx = useRef<AudioContext | null>(null);
  const lastBeat = useRef(0);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0);
      setMoving(true);
      if (stopTimer.current) clearTimeout(stopTimer.current);
      stopTimer.current = setTimeout(() => setMoving(false), 260);
      // Three-beat gallop, at most once every 0.45 s, only when switched on.
      const c = ctx.current;
      if (c && localStorage.getItem(SOUND_KEY) === "on" && performance.now() - lastBeat.current > 450) {
        lastBeat.current = performance.now();
        const t = c.currentTime + 0.01;
        hoof(c, t, 0.5);
        hoof(c, t + 0.09, 0.4);
        hoof(c, t + 0.18, 0.6);
      }
    };
    // Browsers allow sound only after a tap or key press: wake it on the first one if hoofbeats were left on.
    const wake = () => {
      if (soundOn() && !ctx.current) ctx.current = new AudioContext();
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointerdown", wake, { once: true });
    addEventListener("keydown", wake, { once: true });
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("pointerdown", wake);
      removeEventListener("keydown", wake);
    };
  }, [pathname]);

  // Home has its own stallion, and nothing may pass over its Book Now button.
  if (pathname === "/" || HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  function toggle() {
    const next = !sound;
    localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    soundListeners.forEach((fn) => fn());
    if (next && !ctx.current) ctx.current = new AudioContext();
    if (next) void ctx.current?.resume();
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 h-10 [--horse:84px] sm:[--horse:124px]">
      <div
        className={`gallop absolute -bottom-2 w-[var(--horse)] ${moving ? "is-moving" : ""}`}
        style={{ left: `calc(${progress} * (100% - var(--horse) - 64px) + 56px)` }}
      >
        <span aria-hidden className="gallop-run" />
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={sound}
        title={sound ? "Hoofbeats on: turn off" : "Turn on hoofbeats as you scroll"}
        className="pointer-events-auto absolute bottom-0 left-3 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#f2b705]/60 bg-[#1e1146]/90 text-[#f2b705]"
      >
        <span className="sr-only">{sound ? "Turn hoofbeat sound off" : "Turn hoofbeat sound on"}</span>
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor" />
          {sound ? <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /> : <path d="m22 9-6 6M16 9l6 6" />}
        </svg>
      </button>
    </div>
  );
}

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

/** A galloping horse in silhouette, facing right. Takes its colour from currentColor. */
function Horse({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 120" className={className} aria-hidden fill="currentColor">
      {/* body */}
      <path d="M55 48 C70 36 118 33 140 39 C155 43 159 60 151 70 C139 80 92 82 68 78 C52 75 44 60 55 48Z" />
      {/* neck */}
      <path d="M126 46 C132 30 145 17 160 11 L171 10 C177 21 169 35 161 48 C157 56 153 62 149 67Z" />
      {/* head */}
      <path d="M159 12 C165 5 175 5 181 11 L197 27 C201 31 199 38 192 38 L182 36 C175 34 169 30 165 26Z" />
      <path d="M166 9 L168 -1 L174 8Z" />
      {/* mane */}
      <path d="M128 42 C134 25 148 11 165 6 C153 16 145 29 141 44Z" opacity="0.8" />
      {/* tail */}
      <path d="M56 52 C40 41 19 44 3 58 C20 54 35 58 48 63 C38 66 28 73 21 81 C37 72 50 70 59 66Z" />
      {/* legs */}
      <g fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path className="leg-a" d="M144 66 L161 84 L183 81" />
        <path className="leg-b" d="M136 70 L147 92 L165 100" />
        <path className="leg-a" d="M72 70 L52 84 L30 86" />
        <path className="leg-b" d="M81 74 L63 96 L45 104" />
      </g>
    </svg>
  );
}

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
 * Developer guide 7 (P3): a horse that gallops across the page as you scroll,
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
      stopTimer.current = setTimeout(() => setMoving(false), 180);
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
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 h-10">
      <div
        className={`gallop absolute bottom-0 h-10 w-[74px] text-[#f2b705] drop-shadow-[0_1px_1px_rgba(30,17,70,0.6)] ${moving ? "is-moving" : ""}`}
        style={{ left: `calc(${progress} * (100% - 74px - 64px) + 56px)` }}
      >
        <Horse className="h-full w-full" />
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

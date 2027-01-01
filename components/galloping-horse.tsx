"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Pages where it would get in the way of a form or a bottom bar.
const HIDDEN_ON = ["/categories", "/prizes", "/book", "/booking", "/admin", "/check-in", "/my-run", "/schools", "/volunteer"];
const SOUND_KEY = "sm-hoofbeats";
// The visitor's sound choice, kept in this browser.
const soundListeners = new Set<() => void>();
const soundOn = () => localStorage.getItem(SOUND_KEY) === "on";
const subscribeSound = (fn: () => void) => {
  soundListeners.add(fn);
  return () => soundListeners.delete(fn);
};

const PICTURES = 24, COLUMNS = 6, ROWS = 4;

/**
 * Moves the horse. He follows the scroll like a weight on a spring, so he speeds up and slows down
 * instead of jumping with each turn of the wheel; his legs go faster and slower with him, and he
 * turns round when the page goes back up. Only transforms change, so the page is never laid out again.
 */
function runWithScroll(horse: HTMLElement, sheet: HTMLElement) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let room = 0, end = 1, x = 0, speed = 0, stride = 0, pace = 0, facing = 1, turn = 1, far = 0, last = 0, scrolled = 0, frame = 0, shown = -1;
  const goal = () => Math.min(1, Math.max(0, scrollY / end)) * room;
  const draw = () => {
    const across = Math.sin((turn * Math.PI) / 2);
    horse.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)${across === 1 ? "" : ` scaleX(${across.toFixed(3)})`}`;
    const n = Math.floor(stride * PICTURES) % PICTURES;
    if (n === shown) return;
    shown = n;
    sheet.style.transform = `translate3d(${(-100 * (n % COLUMNS)) / COLUMNS}%, ${(-100 * Math.floor(n / COLUMNS)) / ROWS}%, 0)`;
  };
  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)), to = goal();
    last = now;
    const off = x - to, pull = (speed + 8 * off) * dt, ease = Math.exp(-8 * dt);
    x = to + (off + pull) * ease;
    speed = (speed - 8 * pull) * ease;
    // A small scroll back does not turn him round.
    far = facing > 0 ? Math.max(far, to) : Math.min(far, to);
    if ((far - to) * facing > Math.max(12, room * 0.035)) { facing = -facing; far = to; }
    turn += Math.sign(facing - turn) * Math.min(Math.abs(facing - turn), dt * 9);
    const v = Math.abs(speed), running = v > 5 || now - scrolled < 140;
    pace += ((running ? Math.min(2.1, 1.25 + v / 420) : 0) - pace) * (1 - Math.exp(-(running ? 12 : 6) * dt));
    stride = (stride + pace * dt) % 1;
    const done = !running && pace < 0.04 && Math.abs(x - to) < 0.1 && turn === facing;
    if (done) { x = to; speed = pace = 0; }
    draw();
    frame = done ? 0 : requestAnimationFrame(tick);
  };
  const onScroll = () => {
    if (still.matches) { x = goal(); draw(); return; }
    scrolled = performance.now();
    if (!frame) { last = scrolled; frame = requestAnimationFrame(tick); }
  };
  // The page or the window changed size: he stands at his new place at once.
  const measure = () => {
    end = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    room = Math.max(0, (horse.parentElement?.clientWidth ?? 0) - horse.offsetWidth - 64);
    if (!frame) { x = far = goal(); draw(); }
  };
  const size = new ResizeObserver(measure);
  size.observe(document.body);
  if (horse.parentElement) size.observe(horse.parentElement);
  addEventListener("resize", measure);
  addEventListener("scroll", onScroll, { passive: true });
  measure();
  return () => {
    size.disconnect();
    removeEventListener("resize", measure);
    removeEventListener("scroll", onScroll);
    cancelAnimationFrame(frame);
  };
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
 * Developer guide 7 (P3): a horse that gallops across the page as you scroll (since 30 December
 * 2026 the hero's own stallion and rider: scripts/little-stallion.mjs),
 * with a hoofbeat sound that is off until the visitor turns it on. With
 * "reduce motion" switched on, the horse stays still (it only moves with the page).
 */
export function GallopingHorse() {
  const pathname = usePathname();
  const horse = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLSpanElement>(null);
  const sound = useSyncExternalStore(subscribeSound, soundOn, () => false);
  const ctx = useRef<AudioContext | null>(null);
  const lastBeat = useRef(0);

  // He steps aside while the packages are at the bottom of the screen, so he never covers a distance or a button.
  const [away, setAway] = useState(false);
  useEffect(() => {
    const under = new Set<Element>();
    const seen = new IntersectionObserver((list) => {
      for (const e of list) under[e.isIntersecting ? "add" : "delete"](e.target);
      setAway(under.size > 0);
    }, { rootMargin: "-86% 0px 0px 0px" });
    // On phones #packages has no booking buttons: the phone list is marked instead.
    document.querySelectorAll(matchMedia("(min-width: 640px)").matches ? "#packages" : "[data-horse-away]").forEach((el) => seen.observe(el));
    return () => {
      seen.disconnect();
      setAway(false);
    };
  }, [pathname]);

  useEffect(() => (horse.current && sheet.current ? runWithScroll(horse.current, sheet.current) : undefined), [pathname]);

  useEffect(() => {
    const onScroll = () => {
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
    <div className={`pointer-events-none fixed inset-x-0 bottom-3 z-30 h-10 transition-[opacity,visibility] duration-200 [--horse:88px] sm:[--horse:128px] ${away ? "invisible opacity-0" : ""}`}>
      <div ref={horse} className="gallop absolute -bottom-2 left-14 w-[var(--horse)]">
        <span aria-hidden className="gallop-run">
          <span ref={sheet} />
        </span>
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

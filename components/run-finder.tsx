"use client";

import { useEffect, useRef, useState } from "react";
import { PickMyRun } from "@/components/pick-my-run";
import { onIntroReady } from "@/lib/intro";
import { lenisRef } from "@/lib/lenis";

const SEEN_KEY = "sm-finder-seen";
// A browser that keeps nothing (private windows, blocked storage) shows it on every opening.
const seen = () => { try { return sessionStorage.getItem(SEEN_KEY) === "1"; } catch { return false; } };
const markSeen = () => { try { sessionStorage.setItem(SEEN_KEY, "1"); } catch {} };

/**
 * "Not sure? Pick my run" pops up as Categories opens (Maya, 30 December 2026): once in a visit, and
 * whenever its button is pressed. Links that ask for a package (#packages, #pkg-...) go straight to it;
 * links to #pick-my-run always open it.
 */
export function RunFinder() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [round, setRound] = useState(0);

  const open = () => {
    const d = dialog.current;
    if (!d || d.open) return;
    setRound((n) => n + 1); // from the first question each time
    d.showModal();
    markSeen();
    lenisRef.current?.stop();
    document.documentElement.style.overflow = "hidden";
  };
  const free = () => {
    lenisRef.current?.start();
    document.documentElement.style.overflow = "";
  };

  useEffect(() => {
    let timer = 0;
    const box = dialog.current;
    const asked = () => location.hash === "#pick-my-run";
    const off = onIntroReady(() => {
      if (!asked() && (location.hash || seen())) return;
      timer = window.setTimeout(open, 450);
    });
    const onHash = () => { if (asked()) open(); };
    addEventListener("hashchange", onHash);
    return () => {
      off();
      window.clearTimeout(timer);
      removeEventListener("hashchange", onHash);
      // Left through "Book this run": an open dialog would lock the next page.
      box?.close();
      free();
    };
  }, []);

  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex min-h-12 w-fit cursor-pointer items-center border-2 border-[#3b1f8e] bg-transparent px-5 text-base font-bold text-ink transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
      >
        Not sure? Pick my run
      </button>
      <dialog
        ref={dialog}
        aria-label="Not sure? Pick my run"
        data-lenis-prevent
        onClose={() => {
          free();
          if (location.hash === "#pick-my-run") history.replaceState(history.state, "", location.pathname + location.search);
        }}
        // A press on the dark part outside closes it.
        onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}
        className="finder theme-light m-auto max-h-[calc(100dvh-24px)] w-[min(760px,calc(100vw-24px))] overflow-y-auto overscroll-contain border-0 bg-navy p-0 text-ink"
      >
        <div className="relative">
          <PickMyRun key={round} onBook={close} />
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-2 top-2 grid size-11 cursor-pointer place-items-center border-0 bg-transparent text-ink hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
          >
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        <button
          type="button"
          onClick={close}
          className="flex min-h-14 w-full cursor-pointer items-center justify-center border-0 bg-[#3b1f8e] px-5 text-base font-bold text-[#f8f3fe] transition-colors hover:bg-[#1e1146] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-gold"
        >
          See all packages
        </button>
      </dialog>
    </>
  );
}

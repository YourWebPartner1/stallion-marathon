"use client";

import { useEffect, useRef, useState } from "react";
import { Ticket } from "@/components/ticket";

/**
 * The start-line film on the home page (Maya, 29 November 2026): runners and the
 * lead horse at the start. Browsers only allow a video to start by itself when it
 * is muted, so it opens muted and the visitor turns the sound on with the button.
 * It plays only while on screen and loads only when it gets close, so the top of
 * the page stays fast. Visitors who prefer reduced motion get the first frame and
 * a play button.
 */
export function StartLineVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [still, setStill] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) queueMicrotask(() => setStill(true));
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
        if (reduce) return;
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  function toggleSound() {
    const video = ref.current;
    if (!video) return;
    const on = !sound;
    video.muted = !on;
    if (on) {
      // Start again from the top so the visitor hears it from the beginning.
      video.currentTime = 0;
      video.play().catch(() => {});
    }
    setSound(on);
  }

  return (
    <Ticket fill="navy" padding="p-2 sm:p-3">
      <figure className="m-0">
        <div className="relative">
          <video
            ref={ref}
            src={near ? "/video/start-line.mp4" : undefined}
            // A still of the first frame (36 KB), so the frame is never an empty box while the video loads.
            poster="/video/start-line-poster.webp"
            muted
            loop
            playsInline
            // Starts once the file is attached; the observer pauses and resumes it as it leaves and re-enters the screen.
            autoPlay={near && !still}
            preload={near ? "auto" : "none"}
            controls={still}
            aria-label="Runners and the lead horse at the start line on a lakeside road in Hyderabad"
            className="block aspect-video h-auto w-full bg-[#1e1146] object-cover"
          />
          {!still && (
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={sound}
              className="label absolute bottom-2 right-2 flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 bg-[#1e1146]/80 px-3 py-2 sm:px-4 text-[0.8rem] text-[#f8f3fe] backdrop-blur transition-colors duration-300 hover:bg-[#c6f432] hover:text-[#1e1146] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6f432] sm:bottom-4 sm:right-4"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
                {sound ? (
                  <>
                    <path d="M16.5 8.5a5 5 0 0 1 0 7" />
                    <path d="M19 6a8.5 8.5 0 0 1 0 12" />
                  </>
                ) : (
                  <path d="M16.5 9.5l5 5m0-5l-5 5" />
                )}
              </svg>
              {/* Phones show the speaker icon only, so the button does not cover the small video. */}
              <span className="sr-only sm:not-sr-only">{sound ? "Sound on" : "Turn sound on"}</span>
            </button>
          )}
        </div>
        <figcaption className="label flex flex-wrap justify-between gap-x-4 gap-y-1 px-1 pb-1 pt-3 text-muted">
          <span>Fig. 01 · The start</span>
          <span>Race day · 14.03.27</span>
        </figcaption>
      </figure>
    </Ticket>
  );
}

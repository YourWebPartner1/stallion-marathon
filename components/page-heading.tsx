"use client";

import type { CSSProperties, ReactNode } from "react";
import { FitText } from "@/components/fit-text";
import { ChessKnight } from "@/components/chess-knight";

// The entrances are plain CSS (globals.css .enter-rise / .enter-fade), so they start
// with the first paint instead of waiting for the page's scripts.
const at = (d: number, extra: Record<string, string> = {}) => ({ "--d": `${d}s`, ...extra }) as CSSProperties;

/**
 * Inner-page heading in the reference layout: an edge-to-edge title, then a
 * 12-column row with a gold diamond ornament, a statement whose lines rise in,
 * and an aside (usually a count, a caption and a small ledger).
 */
export function PageHeading({
  title,
  label,
  statement,
  aside,
}: {
  title: string;
  /** Optional small gold line above the title, e.g. the page's full name. */
  label?: string;
  statement: string[];
  aside: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-10 max-sm:gap-4">
      <div className="flex flex-col gap-4">
        {label && (
          <p className="m-0 overflow-y-clip text-center text-[clamp(0.75rem,1.188vw,1.07rem)] uppercase tracking-[0.1475em] text-gold">
            <span className="enter-rise block" style={at(0, { "--from": "100%", "--dur": "0.7s" })}>
              {label}
            </span>
          </p>
        )}
        <h1 className="caps m-0 text-[14vw] leading-[0.9] text-ink">
          <FitText immediate lines={[title]} />
        </h1>
      </div>

      <div className="grid gap-y-10 pt-6 max-sm:gap-y-5 max-sm:pt-0 lg:grid-cols-12 lg:gap-x-6">
        <div aria-hidden className="flex max-sm:hidden items-center gap-4 self-start pt-[0.9em] lg:col-span-2">
          <span className="h-px flex-1 bg-gold/40" />
          <ChessKnight className="text-[22px] text-gold" />
          <span className="h-px flex-1 bg-gold/40" />
        </div>

        <p className="display m-0 text-[clamp(28px,2.31vw,44px)] leading-[1.12] tracking-[-0.02em] lg:col-span-5 lg:col-start-4">
          {statement.map((line, i) => (
            <span key={i} className="-my-[0.14em] block overflow-hidden py-[0.14em]">
              <span className="enter-rise block" style={at(0.1 + i * 0.07, { "--from": "110%" })}>
                {line}
              </span>
            </span>
          ))}
        </p>

        <div className="enter-fade lg:col-span-3 lg:col-start-10" style={at(0.15)}>
          {aside}
        </div>
      </div>
    </header>
  );
}

/** Count, caption and a ruled ledger of label / value rows, as in the reference aside. */
export function CountLedger({
  count,
  caption,
  rows,
  phoneRows = true,
}: {
  count: string;
  caption: string;
  rows: { label: string; value: string }[];
  /** Off where phones show the same list again just below. */
  phoneRows?: boolean;
}) {
  // A date as the big figure only repeats the caption on phones.
  const date = /^\d\d\.\d\d$/.test(count);
  return (
    <div className="flex flex-col gap-2 max-sm:flex-row max-sm:flex-wrap max-sm:items-baseline">
      <p className={`caps m-0 text-[clamp(56px,3.99vw,76px)] leading-[0.9] max-sm:text-[30px] ${date ? "max-sm:hidden" : ""}`}>{count}</p>
      <p className="m-0 text-base leading-[1.2] text-ink/60 max-sm:text-lg max-sm:text-ink/80">{caption}</p>
      <dl className={`m-0 mt-4 flex w-full flex-col ${phoneRows ? "max-sm:mt-1" : "max-sm:hidden"} border-t border-ink/20`}>
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-4 border-b border-ink/20 py-2 text-base leading-[1.25]">
            <dt>{r.label}</dt>
            <dd className="m-0 tabular-nums text-ink/60">{r.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

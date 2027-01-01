"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { TrackOnView } from "@/components/analytics";
import { PlacesLeft } from "@/components/places-left";
import { packageCards, runLine, runPlace, type CardItem, type PackageCard } from "@/lib/package-cards";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const SHOWN = 11; // any more open under "See more"

function Item({ item }: { item: CardItem }) {
  return (
    <li className={`flex items-start gap-2.5 text-[1rem] leading-[1.35] ${item.included ? "" : "text-[#1e1146]/60"}`}>
      {item.included ? (
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          className="mt-[0.1em] size-[1.1em] shrink-0 text-[#3b1f8e]"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3.5 10.5 8 15 16.5 5.5" />
        </svg>
      ) : (
        <span aria-hidden className="flex w-[1.1em] shrink-0 justify-center">
          –
        </span>
      )}
      <span>
        {!item.included && <span className="sr-only">Not included: </span>}
        {item.text}
      </span>
    </li>
  );
}

function RunTag({ card }: { card: PackageCard }) {
  return (
    <p className={`m-0 px-5 py-3 text-[0.95rem] font-semibold leading-tight ${card.run === "virtual" ? "bg-[#ab71e3] text-[#1e1146]" : "bg-[#3b1f8e] text-[#f8f3fe]"}`}>
      {runLine[card.run]}
      <span className="block text-[0.85rem] font-normal">{runPlace[card.run]}</span>
    </p>
  );
}

/** On phones a card is one short row until it is tapped; on wider screens it is always open. */
function Card({ card, open, onToggle }: { card: PackageCard; open: boolean; onToggle: () => void }) {
  const [id, setId] = useState(card.options[0].id);
  const option = card.options.find((o) => o.id === id) ?? card.options[0];
  const more = card.items.length > SHOWN + 1 ? card.items.slice(SHOWN) : [];
  const shown = more.length ? card.items.slice(0, SHOWN) : card.items;
  return (
    <article id={`pkg-${card.key}`} className="flex scroll-mt-32 flex-col border border-[#3b1f8e]/30 bg-white text-[#1e1146]">
      <div className="relative flex flex-col gap-4 p-5 max-sm:gap-2.5 max-sm:pr-14">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`pkg-${card.key}-more`}
          aria-label={`${card.name}: ${open ? "close" : "see details and book"}`}
          onClick={onToggle}
          className="absolute inset-0 z-10 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#f2b705] sm:hidden"
        >
          <svg aria-hidden viewBox="0 0 24 24" className={`absolute right-4 top-1/2 size-7 -translate-y-1/2 text-[#3b1f8e] transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </button>
        <div className="flex flex-col gap-1.5 sm:min-h-[6.4rem]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-[1.6rem] font-bold leading-tight tracking-[-0.01em]">{card.name}</h3>
            {card.badge && <span className="bg-[#f2b705] px-2 py-1 text-[0.8rem] font-bold leading-none">{card.badge}</span>}
          </div>
          <p className="m-0 text-[1rem] leading-[1.35] text-[#1e1146]/75">{card.line}</p>
        </div>
        <p className="m-0 flex items-baseline gap-2" aria-live="polite">
          {card.options.length > 1 && !open && <span className="text-[0.95rem] text-[#1e1146]/75 sm:hidden">From</span>}
          <span className={`text-[2.4rem] font-extrabold leading-none tracking-[-0.02em] tabular-nums ${open ? "" : "max-sm:text-[1.7rem]"}`}>{rupees(option.price)}</span>
          <span className="text-[0.95rem] text-[#1e1146]/75">+ GST</span>
        </p>
      </div>
      <div id={`pkg-${card.key}-more`} className={`flex flex-1 flex-col ${open ? "" : "max-sm:hidden"}`}>
      <RunTag card={card} />
      <div className="flex flex-1 flex-col gap-5 p-5">
        {card.options.length > 1 ? (
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 p-0 text-[0.95rem] font-semibold">Choose your distance</legend>
            <div className="flex flex-wrap gap-2">
              {card.options.map((o) => (
                <label key={o.id} className="relative cursor-pointer">
                  <input
                    type="radio"
                    name={`distance-${card.key}`}
                    value={o.id}
                    checked={o.id === id}
                    onChange={() => setId(o.id)}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-11 items-center border border-[#3b1f8e]/40 px-3 text-[0.95rem] font-semibold tabular-nums transition-colors hover:border-[#3b1f8e] peer-checked:border-[#3b1f8e] peer-checked:bg-[#3b1f8e] peer-checked:text-[#f8f3fe] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#3b1f8e]">
                    {o.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="m-0 flex min-h-11 items-center text-[0.95rem] font-semibold">Any race distance, 5 to 50 km</p>
        )}
        <div className="flex flex-1 flex-col gap-2.5 border-t border-[#3b1f8e]/20 pt-4">
          <p className="m-0 text-[0.95rem] font-semibold">What you get</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {shown.map((x) => (
              <Item key={x.text} item={x} />
            ))}
          </ul>
          {more.length > 0 && (
            <details>
              <summary className="min-h-11 cursor-pointer py-2.5 text-[0.95rem] font-semibold underline underline-offset-4">See {more.length} more</summary>
              <ul className="m-0 flex list-none flex-col gap-2 p-0 pt-1">
                {more.map((x) => (
                  <Item key={x.text} item={x} />
                ))}
              </ul>
            </details>
          )}
        </div>
        {card.places && <PlacesLeft group={card.places} always={card.options.length === 1} className="text-[#b42318]" />}
        <Link href={`/book/details?pkg=${option.id}#booking`} className="cta book-btn flex min-h-14 items-center justify-center px-5 text-[1.1rem]">
          {card.apply ? "Apply Now" : "Book Now"}
          <span className="sr-only">
            : {card.name}
            {card.options.length > 1 ? `, ${option.label}` : ""}, {rupees(option.price)} plus GST
          </span>
        </Link>
      </div>
      </div>
    </article>
  );
}

const groupTitle = { virtual: ["Virtual Run", "1–7 February 2027 · anywhere in India"], race: ["Race Day", "14 March 2027 · Hyderabad"] } as const;

/**
 * Every package, side by side on laptops; on phones a short list in two groups, opened with a tap.
 * `run` keeps one run's packages only; a run with a single package starts open.
 */
export function PackageCards({ run, section = "Categories" }: { run?: PackageCard["run"]; section?: string }) {
  const cards = run ? packageCards.filter((c) => c.run === run) : packageCards;
  const [open, setOpen] = useState<string | null>(cards.length === 1 ? cards[0].key : null);

  // Links to one package (#pkg-basic) open it.
  useEffect(() => {
    const show = () => {
      const key = location.hash.replace("#pkg-", "");
      if (location.hash.startsWith("#pkg-") && packageCards.some((c) => c.key === key)) setOpen(key);
    };
    show();
    addEventListener("hashchange", show);
    return () => removeEventListener("hashchange", show);
  }, []);

  return (
    <>
      <TrackOnView event="view_pricing" params={{ section }} />
      {cards.length > 1 && <p className="m-0 mb-4 text-base font-semibold sm:hidden">Tap a package to see what you get and book.</p>}
      <div className="grid gap-5 max-sm:gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => (
          <Fragment key={c.key}>
            {!run && c.run !== cards[i - 1]?.run && (
              <div className={`flex flex-col gap-0.5 sm:hidden ${i ? "mt-5" : ""}`}>
                <h2 className="m-0 text-2xl font-bold leading-tight">{groupTitle[c.run][0]}</h2>
                <p className="m-0 text-base text-ink/75">{groupTitle[c.run][1]}</p>
              </div>
            )}
            <Card card={c} open={open === c.key} onToggle={() => setOpen(open === c.key ? null : c.key)} />
          </Fragment>
        ))}
      </div>
    </>
  );
}

/** One run's packages on phones, in place of the longer lists laptops show. */
export function PhonePackages({ run, title, note }: { run: PackageCard["run"]; title: string; note?: string | null }) {
  return (
    <section data-horse-away aria-label={title} className="sm:hidden">
      <h2 className="m-0 mb-2 text-2xl font-bold leading-tight">{title}</h2>
      <PackageCards run={run} section={title} />
      {note && <p className="m-0 mt-4 text-base text-ink/75">{note}</p>}
    </section>
  );
}

/** Home: the four main packages in brief. Each Book Now opens that package on Categories. Phones get the short list. */
export function PackagesPreview() {
  return (
    <>
    <div className="sm:hidden">
      <PackageCards section="Home" />
    </div>
    <div className="grid gap-5 max-sm:hidden sm:grid-cols-2 lg:grid-cols-4">
      {packageCards.slice(0, 4).map((c) => (
        <article key={c.key} className="flex flex-col border border-[#3b1f8e]/30 bg-white text-[#1e1146]">
          <div className="flex flex-col gap-3 p-5">
            <h3 className="m-0 text-[1.6rem] font-bold leading-tight tracking-[-0.01em]">{c.name}</h3>
            <p className="m-0 flex flex-wrap items-baseline gap-x-2">
              <span className="text-[0.95rem] text-[#1e1146]/75">From</span>
              <span className="text-[2rem] font-extrabold leading-none tabular-nums">{rupees(Math.min(...c.options.map((o) => o.price)))}</span>
              <span className="text-[0.95rem] text-[#1e1146]/75">+ GST</span>
            </p>
          </div>
          <RunTag card={c} />
          <div className="flex flex-1 flex-col gap-4 p-5">
            <ul className="m-0 flex flex-1 list-none flex-col gap-2 p-0">
              {c.items
                .filter((x) => x.included)
                .slice(0, 5)
                .map((x) => (
                  <Item key={x.text} item={x} />
                ))}
            </ul>
            <Link href={`/categories#pkg-${c.key}`} className="cta book-btn flex min-h-14 items-center justify-center px-5 text-[1.1rem]">
              Book Now<span className="sr-only">: {c.name}</span>
            </Link>
          </div>
        </article>
      ))}
    </div>
    </>
  );
}

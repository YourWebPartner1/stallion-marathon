"use client";

import Link from "next/link";
import { useState } from "react";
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

function Card({ card }: { card: PackageCard }) {
  const [id, setId] = useState(card.options[0].id);
  const option = card.options.find((o) => o.id === id) ?? card.options[0];
  const more = card.items.length > SHOWN + 1 ? card.items.slice(SHOWN) : [];
  const shown = more.length ? card.items.slice(0, SHOWN) : card.items;
  return (
    <article id={`pkg-${card.key}`} className="flex scroll-mt-32 flex-col border border-[#3b1f8e]/30 bg-white text-[#1e1146]">
      <div className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5 sm:min-h-[6.4rem]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-[1.6rem] font-bold leading-tight tracking-[-0.01em]">{card.name}</h3>
            {card.badge && <span className="bg-[#f2b705] px-2 py-1 text-[0.8rem] font-bold leading-none">{card.badge}</span>}
          </div>
          <p className="m-0 text-[1rem] leading-[1.35] text-[#1e1146]/75">{card.line}</p>
        </div>
        <p className="m-0 flex items-baseline gap-2" aria-live="polite">
          <span className="text-[2.4rem] font-extrabold leading-none tracking-[-0.02em] tabular-nums">{rupees(option.price)}</span>
          <span className="text-[0.95rem] text-[#1e1146]/75">+ GST</span>
        </p>
      </div>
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
    </article>
  );
}

/** Every package, side by side on laptops and stacked on phones. */
export function PackageCards() {
  return (
    <>
      <TrackOnView event="view_pricing" params={{ section: "Categories" }} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {packageCards.map((c) => (
          <Card key={c.key} card={c} />
        ))}
      </div>
    </>
  );
}

/** Home: the four main packages in brief. Each Book Now opens that package on Categories. */
export function PackagesPreview() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { PlacesLeft } from "@/components/places-left";
import { packageCards } from "@/lib/package-cards";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** The packages in short (Maya, December 2026): pick one, pick a distance, book. The full lists stay on Categories. */
export function BookOptions({ run }: { run: "virtual" | "race" }) {
  const cards = packageCards.filter((c) => c.run === run);
  const [key, setKey] = useState(cards[0].key);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const card = cards.find((c) => c.key === key)!;
  const option = card.options.find((o) => o.id === picked[card.key]) ?? card.options[0];
  const distances = (
    <fieldset className="m-0 border-0 p-0">
      <legend className="mb-2 p-0 text-base font-semibold">Choose your distance</legend>
      <div className="flex flex-wrap gap-2">
        {card.options.map((o) => (
          <label key={o.id} className="relative cursor-pointer">
            <input type="radio" name="book-distance" value={o.id} checked={o.id === option.id} onChange={() => setPicked((p) => ({ ...p, [card.key]: o.id }))} className="peer sr-only" />
            <span className="flex min-h-11 items-center border border-[#3b1f8e]/40 px-3 text-base font-semibold tabular-nums transition-colors hover:border-[#3b1f8e] peer-checked:border-[#3b1f8e] peer-checked:bg-[#3b1f8e] peer-checked:text-[#f8f3fe]">
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="flex flex-col gap-5">
      {cards.length > 1 && (
        <fieldset className="m-0 border-0 p-0">
          <legend className="sr-only">Choose your package</legend>
          <div className="flex flex-col gap-px bg-[#3b1f8e]/25 p-px">
            {cards.map((c) => {
              const from = Math.min(...c.options.map((o) => o.price));
              return (
                <label key={c.key} className="relative cursor-pointer">
                  <input type="radio" name="book-package" value={c.key} checked={c.key === key} onChange={() => setKey(c.key)} className="peer sr-only" />
                  <span className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-4 bg-white px-4 py-2.5 transition-colors hover:bg-[#ebddfb] peer-checked:bg-[#3b1f8e] peer-checked:text-[#f8f3fe]">
                    <span>
                      <span className="block text-lg font-bold leading-tight">{c.name}</span>
                      <span className="block text-[0.95rem] leading-[1.3] opacity-85">{c.line}</span>
                    </span>
                    <span className="whitespace-nowrap text-right font-bold tabular-nums">
                      {c.options.length > 1 && <span className="block text-sm font-normal leading-none opacity-85">from</span>}
                      {rupees(from)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {card.options.length > 1 ? distances : <p className="m-0 text-base">Any race distance, 5 to 50 km. You choose it next.</p>}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-[400px]:gap-x-3 border-t border-[#3b1f8e]/25 pt-5">
        <p className="m-0 flex items-baseline gap-2" aria-live="polite">
          <span className="text-[2.2rem] font-extrabold leading-none tracking-[-0.02em] tabular-nums">{rupees(option.price)}</span>
          <span className="text-base">+ GST</span>
        </p>
        <Link href={`/book/details?pkg=${option.id}#booking`} className="cta book-btn flex min-h-14 flex-1 items-center justify-center whitespace-nowrap px-4 text-[1.15rem] max-[400px]:px-2">
          {card.apply ? "Apply Now" : "Book Now"}
          <span className="sr-only">
            : {card.name}, {option.label}
          </span>
        </Link>
      </div>
      {card.places && <PlacesLeft group={card.places} always={card.options.length === 1} className="text-[#b42318]" />}
    </div>
  );
}

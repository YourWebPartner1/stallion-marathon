"use client";

import { useState, type ReactNode } from "react";
import { Accordion } from "@/components/accordion";
import type { Faq } from "@/lib/content";

/**
 * FAQ search (developer guide 4.10): typing shows only the questions whose
 * question or answer contains every word typed; an empty box shows the usual groups.
 */
export function FaqSearch({ groups, children }: { groups: { group: string; items: Faq[] }[]; children: ReactNode }) {
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const all = groups.flatMap((g) => g.items);
  const hits = words.length ? all.filter((f) => words.every((w) => `${f.q} ${f.a}`.toLowerCase().includes(w))) : [];

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        <label htmlFor="faq-search" className="label text-gold">
          Search the questions
        </label>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try refund, T-shirt, kids, delivery…"
          className="block w-full rounded-none border border-ink/40 bg-transparent px-4 py-4 text-lg text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-gold"
        />
        {words.length > 0 && (
          <p role="status" className="m-0 text-sm text-ink/60">
            {hits.length === 0
              ? "No question matches that. Try another word, or call us."
              : `${hits.length} ${hits.length === 1 ? "question matches" : "questions match"}.`}
          </p>
        )}
      </div>
      {words.length ? hits.length > 0 && <Accordion key={query} items={hits} /> : children}
    </div>
  );
}

import Link from "next/link";
import { TrackOnView } from "@/components/analytics";

export type PriceItem = { label: string; sub?: string; price: string; href: string; cta?: string };

/**
 * "Prices at a glance" near the top of a page (Maya, 5 December 2026: people
 * got confused and didn't book). Every package and its price in one row of
 * tiles; tapping a tile opens the booking form with that package chosen.
 */
export function PriceStrip({ title, items, note }: { title: string; items: PriceItem[]; note?: string }) {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <TrackOnView event="view_pricing" params={{ section: title }} />
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 className="m-0 text-[clamp(22px,1.6vw,28px)] font-bold leading-tight tracking-[-0.01em]">{title}</h2>
        <p className="m-0 text-base text-ink/70">{note ?? "Prices exclude GST. Tap a price to book it."}</p>
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {items.map((it) => (
          <li key={it.href + it.label} className="flex">
            <Link
              href={it.href}
              className="group flex w-full flex-col gap-1 border-2 border-[#3b1f8e]/30 bg-navy p-3 transition-colors hover:border-[#3b1f8e] hover:bg-[#3b1f8e] hover:text-[#f8f3fe] focus-visible:border-[#3b1f8e] sm:p-4"
            >
              <span className="text-base font-bold leading-tight">{it.label}</span>
              {it.sub && <span className="text-xs leading-snug opacity-70">{it.sub}</span>}
              <span className="mt-auto pt-2 text-[clamp(22px,1.7vw,28px)] font-extrabold leading-none tabular-nums">{it.price}</span>
              <span className="cta mt-2 bg-[#c6f432] px-2 py-1.5 text-center text-[0.85rem] text-[#1e1146]">{it.cta ?? "Book Now"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

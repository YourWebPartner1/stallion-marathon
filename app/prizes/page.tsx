import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { PrizeTable } from "@/components/prize-table";
import { bookHref } from "@/lib/content";
import { otherPlaces, otherPlacesGift } from "@/lib/prizes";

export const metadata: Metadata = {
  alternates: { canonical: "/prizes" },
  title: "Prizes",
  description: "Race Day prizes worth up to ₹20,00,000 on 14 March 2027, for the first three finishers in every distance, men and women, in Standard and Premium.",
};

/** Prizes (Maya's change document, 20 December 2026). */
export default function PrizesPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(80px,7vw)] pt-[124px] sm:pt-[140px]">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex flex-col gap-3">
            <h1 className="display m-0 text-[clamp(48px,6vw,96px)] leading-none tracking-[-0.02em]">Prizes</h1>
            <p className="display m-0 text-[clamp(26px,2.4vw,40px)] leading-[1.1] text-[#3b1f8e]">Prizes worth up to ₹20,00,000</p>
            <p className="m-0 max-w-2xl text-[clamp(18px,1.4vw,22px)] leading-[1.45]">
              Race Day only, 14 March 2027 at Gachibowli Stadium, Hyderabad. For the first three finishers in every distance, men
              and women, in Standard and Premium. Basic runners do not win prize money; they get goodies.
            </p>
          </div>

          <h2 className="display m-0 text-[clamp(30px,2.8vw,48px)] leading-none">First place</h2>
          <PrizeTable />

          <div className="grid gap-5 sm:grid-cols-2">
            {otherPlaces.map((p) => (
              <div key={p.place} className="flex flex-col gap-2 border border-[#3b1f8e]/30 bg-white p-6 text-[#1e1146]">
                <h2 className="display m-0 text-[clamp(28px,2.4vw,42px)] leading-none">{p.place}</h2>
                <p className="m-0 text-[clamp(28px,2.4vw,40px)] font-bold leading-none tabular-nums text-[#3b1f8e]">₹{p.amount.toLocaleString("en-IN")}</p>
                <p className="m-0 text-lg leading-[1.35]">In every distance, for men and women, in Standard and Premium.</p>
                <p className="m-0 text-lg leading-[1.35]">Plus: {otherPlacesGift.charAt(0).toLowerCase() + otherPlacesGift.slice(1)}.</p>
              </div>
            ))}
          </div>

          <div className="flex justify-center pt-2">
            <ButtonLink href={bookHref} size="large" className="max-sm:w-full">
              Book Now
            </ButtonLink>
          </div>
        </div>
      </section>
    </div>
  );
}

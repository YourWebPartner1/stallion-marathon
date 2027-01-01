import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import Link from "next/link";
import { BookCardArt } from "@/components/book-art";
import { bookSlots } from "@/lib/book-slots";

export const metadata: Metadata = {
  alternates: { canonical: "/book" },
  title: "Book a Marathon, Virtual Run or Workshop in Hyderabad",
  description: "Book Stallion Marathon in Hyderabad on 14 March 2027, the Virtual Run on 1 to 7 February, workshops for everyone, or the pet adoption drive.",
};

/** Book Now (Maya, December 2026): the four things to book. Each opens its own page of details. */
export default function BookPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <Seo trail={[["Book Now", "/book"]]} />
      <section aria-labelledby="book-title" className="px-[max(20px,2.78vw)] pb-24 pt-[116px] sm:pt-[128px]">
        <h1 id="book-title" className="display m-0 mb-7 text-[clamp(38px,3.6vw,60px)] leading-none tracking-[-0.02em]">
          What would you like to book?
        </h1>
        <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {bookSlots.map((s) => (
            <li key={s.id} className="relative flex flex-col border border-[#3b1f8e]/30 bg-white text-[#1e1146]">
              <BookCardArt id={s.id} />
              <p className="m-0 bg-[#3b1f8e] px-5 py-3 text-lg font-bold leading-tight text-[#f8f3fe]">{s.date}</p>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <h2 className="m-0 text-[1.55rem] font-bold leading-tight tracking-[-0.01em]">{s.title}</h2>
                <p className="m-0 text-base font-semibold">{s.who}</p>
                <p className="m-0 flex-1 pb-3 text-base leading-[1.4]">{s.line}</p>
                {/* The whole card opens it. */}
                <Link href={`/book/${s.id}`} className="cta book-btn flex min-h-13 items-center justify-center px-4 text-center text-[1.02rem] before:absolute before:inset-0">
                  {s.button}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

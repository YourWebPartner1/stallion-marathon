import Link from "next/link";
import type { ReactNode } from "react";
import { BookArt } from "@/components/book-art";
import { slotById, type SlotId } from "@/lib/book-slots";
import { site } from "@/lib/content";

/** One thing to book, laid out like an event page: picture, facts, how to book, then the description. */
export function BookEvent({ id, bookTitle, note, more, gift, children }: { id: SlotId; bookTitle: string; /** Phones: price, gift and booking box come first, for visitors from an ad. */ gift?: string; note?: string; more?: { href: string; label: string }; children: ReactNode }) {
  const s = slotById(id);
  const price = s.highlights.find((h) => h.label === "Price")?.value;
  return (
    <div className="theme-light bg-navy text-ink">
      <div className={`mx-auto grid max-w-[1400px] gap-x-12 gap-y-8 ${gift ? "max-lg:gap-y-4" : ""} px-[max(20px,2.78vw)] pb-24 pt-[108px] sm:pt-[116px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]`}>
        <div className={`flex flex-col gap-5 lg:col-start-1 ${gift ? "max-lg:contents" : ""}`}>
          <Link href="/book" className="inline-flex min-h-11 w-fit items-center gap-2 text-base font-semibold underline underline-offset-4">
            <span aria-hidden>←</span> All bookings
          </Link>
          <div className={gift ? "grid grid-cols-[104px_1fr] items-center gap-4 lg:flex lg:flex-col lg:items-stretch lg:gap-5" : "contents"}>
            <BookArt id={id} big small={!!gift} />
            <div>
              <h1 className="display m-0 text-[clamp(38px,4vw,64px)] leading-none tracking-[-0.02em]">{s.title}</h1>
              {gift && (
                <p className="m-0 mt-1.5 text-base leading-[1.35] lg:hidden">
                  <strong className="block text-lg">{price}</strong>
                  {s.date}, {s.who.toLowerCase().replace("india", "India")}
                </p>
              )}
              <p className={`m-0 mt-3 text-lg text-ink/80 ${gift ? "max-lg:hidden" : ""}`}>
                {s.who} · {site.legalName}
              </p>
            </div>
          </div>
          {gift && <p className="m-0 text-base font-semibold leading-[1.35] lg:hidden">{gift}</p>}
          <dl className={`m-0 grid gap-px border border-ink/15 bg-ink/15 sm:grid-cols-2 ${gift ? "max-lg:order-1 max-lg:mt-4" : ""}`}>
            {s.highlights.map((h) => (
              <div key={h.label} className="bg-navy px-4 py-3 sm:last:odd:col-span-2">
                <dt className="text-base text-ink/70">{h.label}</dt>
                <dd className="m-0 text-lg font-semibold leading-[1.3]">{h.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <section id="choose" aria-labelledby="choose-title" className="scroll-mt-28 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-16">
          <div className="border border-[#3b1f8e]/30 bg-white p-5 text-[#1e1146] max-[400px]:p-4 sm:p-6">
            <h2 id="choose-title" className="m-0 mb-4 text-[1.5rem] font-bold leading-tight tracking-[-0.01em]">
              {bookTitle}
            </h2>
            {children}
          </div>
          {(note || more) && (
            <p className="m-0 mt-4 text-base leading-[1.45] text-ink/80">
              {note}{" "}
              {more && (
                <Link href={more.href} className="font-semibold underline underline-offset-4">
                  {more.label}
                </Link>
              )}
            </p>
          )}
        </section>

        <section aria-labelledby="about-title" className={`max-w-[44rem] lg:col-start-1 ${gift ? "max-lg:order-2 max-lg:mt-4" : ""}`}>
          <h2 id="about-title" className="m-0 mb-4 border-t border-ink pt-8 text-[1.7rem] font-bold leading-tight tracking-[-0.01em]">
            About
          </h2>
          <div className="flex flex-col gap-7 text-lg leading-[1.55]">
            {s.about.map((a, i) => (
              <div key={i} className="flex flex-col gap-3">
                {a.title && <h3 className="m-0 text-[1.3rem] font-bold leading-tight">{a.title}</h3>}
                {a.text?.map((t) => (
                  <p key={t} className="m-0">
                    {t}
                  </p>
                ))}
                {a.list && (
                  <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5">
                    {a.list.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

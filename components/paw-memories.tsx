import Image from "next/image";
import Link from "next/link";
import { publicWorkshops } from "@/lib/book-slots";

const photos = [
  { src: "paw-sign", alt: "The Paw Memories sign at the gate" },
  { src: "paw-entrance", alt: "The drive leading to the Paw Memories building" },
  { src: "paw-van", alt: "The Paw Memories van" },
  { src: "paw-hall", alt: "The covered hall at Paw Memories" },
];

const services = [
  "Pick-up by their staff, in a clean van",
  "A private cremation",
  "Ashes returned to your home or clinic",
  "Keepsakes, such as urns, paw prints and tags",
  "Help with paperwork, and support in your grief",
];

/**
 * Paw Memories, on the NGO page and the Workshops page (Maya, 24 December 2026: "Please add this also
 * to workshop", with their leaflet). Services and contacts checked against the leaflet, van and pawmemories.in.
 */
export function PawMemories({ short = false }: { short?: boolean }) {
  // The Workshops page keeps it brief (Maya, 25 December 2026); the NGO page has the full details.
  if (short)
    return (
      <section id="paw-memories" aria-labelledby="paw-title" className="scroll-mt-32 px-[max(20px,2.78vw)] pb-[max(72px,6vw)]">
        <div className="grid items-center gap-x-10 gap-y-6 border-t border-ink pt-10 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-5">
            <h2 id="paw-title" className="display m-0 text-[clamp(32px,3.2vw,56px)] leading-[1.05] tracking-[-0.02em]">
              Paw Memories
            </h2>
            <p className="m-0 text-xl leading-[1.35]">A dignified farewell for your faithful companion</p>
            <p className="m-0 text-lg">
              <Link href="/ngos#paw-memories" className="underline underline-offset-4">See their services</Link>
            </p>
          </div>
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 lg:col-span-7">
            {[photos[0], photos[2]].map((p) => (
              <li key={p.src} className="relative aspect-[4/3] overflow-hidden bg-ink/10">
                <Image src={`/workshops/${p.src}.webp`} alt={p.alt} fill sizes="(max-width: 1023px) 50vw, 29vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  return (
    <section id="paw-memories" aria-labelledby="paw-title" className="scroll-mt-32 px-[max(20px,2.78vw)] pb-[max(56px,5vw)]">
      <div className="mb-8 grid gap-x-12 gap-y-6 border-t border-ink pt-10 lg:grid-cols-12">
        <div className="flex flex-col gap-3 lg:col-span-6">
          <h2 id="paw-title" className="display m-0 text-[clamp(32px,3.2vw,56px)] leading-[1.05] tracking-[-0.02em]">
            Paw Memories
          </h2>
          <p className="m-0 text-xl font-semibold leading-[1.35]">A dignified farewell for your faithful companion</p>
          <p className="m-0 max-w-xl text-lg leading-[1.45]">
            A pet cremation service in Hyderabad, in collaboration with the Greater Hyderabad Municipal Corporation.
          </p>
          <p className="m-0 max-w-xl text-lg leading-[1.45]">
            They hold a workshop in the week of {publicWorkshops.dates}.{" "}
            <Link href="/book/workshops" className="underline underline-offset-4">Book your seat</Link> and we will send you a confirmation.
          </p>
          <p className="m-0 text-lg leading-[1.6]">
            Call <a href="tel:+919100368124" className="whitespace-nowrap underline underline-offset-4">+91 91003 68124</a> or{" "}
            <a href="tel:+918919446782" className="whitespace-nowrap underline underline-offset-4">+91 89194 46782</a>
            <br />
            <a href="https://www.pawmemories.in" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
              www.pawmemories.in<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
        </div>
        <ul className="m-0 flex list-none flex-col border-t border-ink/20 p-0 lg:col-span-6">
          {services.map((s) => (
            <li key={s} className="border-b border-ink/20 py-3 text-lg leading-[1.35]">{s}</li>
          ))}
        </ul>
      </div>
      <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-4 lg:grid-cols-4">
        {photos.map((p) => (
          <li key={p.src} className="relative aspect-[4/3] overflow-hidden bg-ink/10">
            <Image src={`/workshops/${p.src}.webp`} alt={p.alt} fill sizes="(max-width: 1023px) 50vw, 25vw" className="object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}

import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import Image from "next/image";
import { ButtonLink } from "@/components/button-link";
import { VetScene } from "@/components/vet-scene";
import { PawMemories } from "@/components/paw-memories";
import { WalkPhotosCard } from "@/components/workshop-photos";
import { bookHref, causes, ngoPartners } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/ngos" },
  title: "NGO Partners for Animal Care and Wildlife",
  description: `The NGOs taking part in the Stallion Marathon: ${[...ngoPartners.map((n) => n.name), "Paw Memories"].join(", ")}.`,
};

/** Participating NGOs (Maya's change document, 20 December 2026). */
export default function NgosPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <Seo trail={[["Participating NGOs", "/ngos"]]} />
      <section className="px-[max(20px,2.78vw)] pb-16 pt-[124px] sm:pt-[140px]">
        <div className="mb-10 flex flex-col gap-4">
          <h1 className="display m-0 text-[clamp(44px,5.6vw,92px)] leading-none tracking-[-0.02em]">Participating NGOs</h1>
          <p className="m-0 max-w-2xl text-[clamp(18px,1.4vw,22px)] leading-[1.45]">
            These organisations take part in the Stallion Marathon. A portion of our profits goes to animal care and our NGO
            partners.
          </p>
        </div>
        <ul className="m-0 grid list-none gap-5 p-0 lg:grid-cols-2">
          {ngoPartners.map((n) => {
            const cause = causes.find((c) => c.partner === n.name);
            // WildTales has photos (Maya, 31 December 2026), so its card takes the full width.
            const photos = n.name === "WildTales Foundation";
            return (
              <li key={n.name} className={`flex flex-col border border-[#3b1f8e]/30 bg-white text-[#1e1146] ${photos ? "lg:col-span-2 lg:grid lg:grid-cols-3" : ""}`}>
                <div className={photos ? "flex flex-col" : "contents"}>
                {/* The logos are drawn for dark backgrounds. */}
                <div className="flex h-[200px] items-center justify-center bg-[#3b1f8e] p-6">
                  <Image src={n.logo} alt="" width={n.width} height={n.height} sizes="340px" className="max-h-full w-auto max-w-full object-contain" />
                </div>
                <div className="flex flex-1 flex-col gap-3 p-6">
                  <h2 className="m-0 text-2xl font-bold leading-tight">{n.name}</h2>
                  <p className="m-0 flex-1 text-lg leading-[1.45]">{n.about}</p>
                  {cause && <p className="m-0 text-base font-semibold text-[#3b1f8e]">Cause: {cause.title}</p>}
                  {n.url && (
                    <a href={n.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-lg underline underline-offset-4">
                      Visit their website<span className="sr-only">, {n.name} (opens in a new tab)</span>
                    </a>
                  )}
                </div>
                </div>
                {photos && (
                  <div className="p-6 pt-0 lg:col-span-2 lg:pt-6">
                    <WalkPhotosCard />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <PawMemories />

      <section aria-labelledby="care-title" className="theme-dark overflow-hidden px-[max(20px,2.78vw)] pb-[max(56px,5vw)] pt-[max(64px,5.87vw)]">
        <h2 id="care-title" className="display m-0 mb-12 max-w-[24ch] text-[clamp(36px,3.36vw,64px)] leading-[1.05] tracking-[-0.02em]">
          Kind hands for the animals on our streets and in the wild.
        </h2>
        <VetScene className="mx-auto max-w-[1320px]" />
        <div className="mt-12 flex justify-center">
          <ButtonLink href={bookHref} size="large" className="max-sm:w-full">
            Book Now
          </ButtonLink>
        </div>
      </section>
    </div>
  );
}

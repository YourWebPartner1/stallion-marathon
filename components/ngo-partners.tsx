import Image from "next/image";
import { ngoPartners } from "@/lib/content";

/**
 * The NGO line: partner logos in their own colours, for navy bands. Each logo
 * links to the NGO's website once its address is in lib/content.ts. With
 * `details`, a line about each NGO's work sits under its logo (Giving Back).
 */
export function NgoPartners({ className = "", details = false }: { className?: string; details?: boolean }) {
  return (
    <div id="partners" className={`scroll-mt-24 border-t border-[#f8f3fe]/25 pt-8 text-[#f8f3fe] lg:grid lg:grid-cols-12 lg:items-center lg:gap-x-6 ${className}`}>
      <h3 className="m-0 mb-7 text-base font-normal leading-[1.3] text-[#f8f3fe]/70 lg:col-span-3 lg:mb-0">Our NGO partners</h3>
      <ul
        className={`m-0 flex list-none flex-wrap gap-x-[clamp(32px,4.4vw,84px)] gap-y-9 p-0 lg:col-span-9 lg:justify-end ${details ? "items-start" : "items-center"}`}
      >
        {ngoPartners.map((p) => {
          const logo = (
            <Image
              src={p.logo}
              alt={p.name}
              width={p.width}
              height={p.height}
              sizes="300px"
              className="h-[clamp(84px,7vw,124px)] w-auto max-w-full object-contain"
            />
          );
          return (
            <li key={p.name} className={details ? "flex max-w-[360px] flex-col gap-4" : undefined}>
              {p.url ? (
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="block w-fit transition-opacity duration-300 hover:opacity-75">
                  {logo}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                logo
              )}
              {details && (
                <p className="m-0 text-base leading-[1.45] text-[#f8f3fe]/80">
                  <strong className="font-semibold text-[#f8f3fe]">{p.name}.</strong> {p.about}
                  {p.url && (
                    <>
                      {" "}
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap underline underline-offset-4">
                        Visit their website
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

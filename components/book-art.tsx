import Image from "next/image";
import { ngoPartners } from "@/lib/content";
import type { SlotId } from "@/lib/book-slots";

/** The picture on a Book Now card or page: Maya's logo artwork, or the NGOs' own logos. Decorative. */
export function BookArt({ id, big = false }: { id: SlotId; big?: boolean }) {
  const sizes = big ? "(max-width: 1023px) 100vw, 60vw" : "(max-width: 639px) 100vw, 25vw";
  return (
    <div aria-hidden className={`book-art relative overflow-hidden ${big ? "h-[clamp(200px,24vw,360px)]" : "h-[clamp(150px,12.5vw,220px)]"}`}>
      {id === "marathon" && <Image src="/hero/pack.webp" alt="" fill sizes={sizes} preload={big} className="object-contain p-3" />}
      {id === "virtual-run" && <Image src="/book/runner.webp" alt="" fill sizes={sizes} preload={big} className="object-contain p-3" />}
      {id === "workshops" && (
        <>
          <Image src="/book/eagle.webp" alt="" fill sizes={sizes} preload={big} className="object-contain object-[70%_0%] px-[8%] pb-[24%] pt-3" />
          <Image src="/book/tortoise.webp" alt="" width={400} height={200} className="absolute bottom-3 left-[7%] h-[38%] w-auto" />
        </>
      )}
      {id === "adoption-drive" && (
        <div className="absolute inset-0 grid grid-cols-3 items-center gap-[6%] px-[6%]">
          {ngoPartners.map((n) => (
            <Image key={n.name} src={n.logo} alt="" width={n.width} height={n.height} sizes="240px" className="h-auto max-h-[150px] w-full object-contain" />
          ))}
        </div>
      )}
    </div>
  );
}

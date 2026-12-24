import Image from "next/image";

/** In an order that fills every row, on phones (3 across) and laptops (6 across). Wide ones take two places. */
const photos: { src: string; alt: string; wide?: boolean }[] = [
  { src: "parrots", alt: "The host with sun conures on both hands" },
  { src: "lizard", alt: "The host holding a monitor lizard on one arm" },
  { src: "macaw", alt: "A blue and gold macaw on a visitor's arm" },
  { src: "feeding", alt: "Sun conures flying down to be fed" },
  { src: "hall", alt: "Students meeting birds in the bird hall", wide: true },
  { src: "school-group", alt: "A school group with their teachers at the park", wide: true },
  { src: "turtle", alt: "A student smiling with a turtle in both hands" },
  { src: "goats", alt: "Students feeding goats" },
  { src: "rabbit", alt: "Students holding a small furry animal" },
  { src: "perch", alt: "Students looking at two macaws on a perch" },
  { src: "pond", alt: "A guide talking to students beside a pond" },
  { src: "monitor", alt: "The host looking closely at a monitor lizard" },
  { src: "fish", alt: "Young children looking into a fish tank" },
  { src: "enclosure", alt: "Visitors looking at a large bird through a fence" },
  { src: "park-group", alt: "A group of visitors in front of the Kacche Raaste sign", wide: true },
  { src: "snake", alt: "Students watching as one of them holds a snake", wide: true },
  { src: "iguana", alt: "Students at the iguana enclosure" },
  { src: "snake-circle", alt: "Children gathered round to see a snake" },
  { src: "cat", alt: "A long-haired cat on the host's lap" },
  { src: "cat-bench", alt: "The host sitting with a cat" },
];

/** Maya's photos and video from Kacche Raaste, who run the snake and reptile workshops (24 December 2026). */
export function WorkshopPhotos() {
  return (
    <section aria-labelledby="photos-title" className="px-[max(20px,2.78vw)] py-16">
      <div className="mb-10 grid items-start gap-x-12 gap-y-8 border-t border-ink pt-10 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-6">
          <h2 id="photos-title" className="display m-0 text-[clamp(34px,3.4vw,62px)] leading-[1.05] tracking-[-0.02em]">
            Meet the animals
          </h2>
          <p className="m-0 max-w-xl text-lg leading-[1.45]">
            Kacche Raaste Nature Awareness Center runs our Snake Awareness Programme and Reptile Interaction. Their park at Annaram, near Hyderabad, is home to parrots, lizards, turtles and more.
          </p>
          <p className="m-0 max-w-xl text-lg leading-[1.45]">School groups go there to see the animals up close and learn how to care for them. These photos and the video are from their visits.</p>
        </div>
        <video controls muted playsInline preload="none" poster="/workshops/pond-video.webp" width={832} height={464} aria-label="Children around a pond at Kacche Raaste, with their guide (7 seconds, no sound)" className="block h-auto w-full bg-ink/10 lg:col-span-6">
          <source src="/workshops/pond-video.mp4" type="video/mp4" />
        </video>
      </div>
      <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0 sm:gap-4 lg:grid-cols-6">
        {photos.map((p) => (
          <li key={p.src} className={`relative overflow-hidden bg-ink/10 ${p.wide ? "col-span-2" : "aspect-[4/5]"}`}>
            <Image src={`/workshops/${p.src}.webp`} alt={p.alt} fill sizes={p.wide ? "(max-width: 1023px) 66vw, 33vw" : "(max-width: 1023px) 33vw, 17vw"} className="object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}

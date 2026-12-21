import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { bookHref } from "@/lib/content";
import { listWall } from "@/lib/store";

export const metadata: Metadata = {
  title: "Wall of Hoofprints",
  description: "Every runner of the Stallion Marathon, Chapter I, who chose to leave their hoofprint.",
  alternates: { canonical: "/wall" },
};

/** Wall of Hoofprints (developer guide 7, P3): runners who chose, in My Run, to show their first name. */
export default function WallPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <div className="flex flex-col gap-4">
            <p className="label m-0 text-gold">Chapter I · 2027</p>
            <h1 className="display m-0 text-[clamp(44px,5vw,96px)] leading-none tracking-[-0.02em]">Wall of Hoofprints</h1>
            <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
              Every name here is a runner who said yes to the stallion. Booked already? Add yours from My Run.
            </p>
          </div>
          <Suspense fallback={<p className="m-0 text-lg">Loading the wall…</p>}>
            <Wall />
          </Suspense>
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink href={bookHref}>Book Now</ButtonLink>
            <a href="/my-run" className="text-base underline underline-offset-4">
              Add my name (My Run)
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

async function Wall() {
  await connection();
  const all = await listWall().catch(() => []);
  if (!all.length) return <p className="m-0 border-2 border-dashed border-ink/30 p-8 text-lg text-ink/70">The first hoofprints go up as runners add their names. Be the first.</p>;
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-lg font-semibold">
        {all.length} {all.length === 1 ? "runner" : "runners"} and counting
      </p>
      <ul className="m-0 grid list-none gap-px bg-[#3b1f8e]/25 p-px sm:grid-cols-2 lg:grid-cols-4">
        {all.map((w) => (
          <li key={w.rowId} className="flex flex-col gap-1 bg-navy p-4">
            <span className="display text-[1.5rem] leading-tight">{w.name}</span>
            <span className="text-sm text-ink/65">
              {w.run}
              {w.city ? ` · ${w.city}` : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

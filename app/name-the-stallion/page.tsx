import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StallionVote } from "@/components/stallion-vote";
import { stallionVote } from "@/lib/content";

export const metadata: Metadata = {
  title: "Name the stallion",
  description: "Help name the stallion who leads the Stallion Marathon. Cast your vote.",
  alternates: { canonical: "/name-the-stallion" },
};

/** Public vote to name the stallion (developer guide 7, P3). Exists only once Maya sets the names in lib/content.ts. */
export default function NameTheStallionPage() {
  if (!stallionVote.names.length) notFound();
  const closes = new Date(stallionVote.closes).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto flex max-w-4xl flex-col gap-8">
          <p className="label m-0 text-gold">Chapter I · 2027</p>
          <h1 className="display m-0 text-[clamp(44px,5vw,96px)] leading-none tracking-[-0.02em]">Name the stallion</h1>
          <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">He leads the field on race day. You choose what we call him. One vote a day; voting closes on {closes}.</p>
          <StallionVote names={stallionVote.names} />
        </div>
      </section>
    </div>
  );
}

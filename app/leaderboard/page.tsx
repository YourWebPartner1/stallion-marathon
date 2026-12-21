import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { bookHref } from "@/lib/content";
import { MIN_TEAM, teams, type Team } from "@/lib/leaderboard";

export const metadata: Metadata = {
  title: "School and college leaderboard",
  description: "Which school or college brings the most runners to the Stallion Marathon, Chapter I?",
  alternates: { canonical: "/leaderboard" },
};

/** School and college leaderboards (developer guide 4.7 and 7, P3). */
export default function LeaderboardPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto flex max-w-5xl flex-col gap-10">
          <div className="flex flex-col gap-4">
            <p className="label m-0 text-gold">Chapter I · 2027</p>
            <h1 className="display m-0 text-[clamp(44px,5vw,96px)] leading-none tracking-[-0.02em]">Leaderboard</h1>
            <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
              Schools and colleges, ranked by runners booked. Kilometres count once a Virtual Run result is approved. To join your team, type its name under
              &ldquo;School, college or running group&rdquo; when you complete your details. Teams show from {MIN_TEAM} runners.
            </p>
          </div>
          <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>
            <Boards />
          </Suspense>
          <ButtonLink href={bookHref}>Book Now</ButtonLink>
        </div>
      </section>
    </div>
  );
}

async function Boards() {
  await connection();
  const all = await teams().catch(() => [] as Team[]);
  return (
    <div className="grid gap-10">
      <Board title="Schools and colleges" list={all.filter((t) => t.kind === "school")} />
    </div>
  );
}

function Board({ title, list }: { title: string; list: Team[] }) {
  const money = list.some((t) => t.raised != null);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="display m-0 text-[clamp(28px,2.4vw,40px)] leading-none">{title}</h2>
      {list.length === 0 ? (
        <p className="m-0 border-2 border-dashed border-ink/30 p-6 text-base text-ink/70">No team has {MIN_TEAM} runners yet. Yours could be first.</p>
      ) : (
        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr className="border-b-2 border-ink text-sm uppercase tracking-wide text-ink/70">
              <th className="py-2 pr-2 font-semibold">#</th>
              <th className="py-2 pr-2 font-semibold">Team</th>
              <th className="py-2 pr-2 text-right font-semibold">Runners</th>
              <th className="py-2 pr-2 text-right font-semibold">Km run</th>
              {money && <th className="py-2 text-right font-semibold">Raised</th>}
            </tr>
          </thead>
          <tbody>
            {list.slice(0, 50).map((t, i) => (
              <tr key={t.name} className="border-b border-ink/15">
                <td className="py-2 pr-2 tabular-nums">{i + 1}</td>
                <td className="py-2 pr-2 font-semibold">{t.name}</td>
                <td className="py-2 pr-2 text-right tabular-nums">{t.runners}</td>
                <td className="py-2 pr-2 text-right tabular-nums">{t.km}</td>
                {money && <td className="py-2 text-right tabular-nums">₹{(t.raised ?? 0).toLocaleString("en-IN")}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

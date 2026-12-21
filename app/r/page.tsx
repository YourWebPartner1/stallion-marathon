import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { RememberInvite } from "@/components/remember-invite";
import { bookHref } from "@/lib/content";
import { friendsJoined } from "@/lib/referrals";
import { getReferrer } from "@/lib/store";

export const metadata: Metadata = {
  title: "Run with me",
  description: "I'm running the Stallion Marathon, the first marathon led by a stallion. Run with me.",
  robots: { index: false, follow: true },
  openGraph: { images: ["/share-card?run=virtual"] },
};

/** A runner's personal invite page (developer guide 4.13, P3): /r/<code>. Bookings made after opening it count for them. */
export default function InvitePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto max-w-4xl">
          <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>{searchParams.then((q) => <Invite code={String(q.code ?? "")} />)}</Suspense>
        </div>
      </section>
    </div>
  );
}

async function Invite({ code }: { code: string }) {
  await connection();
  const r = await getReferrer(code.toLowerCase());
  if (!r) notFound();
  const joined = await friendsJoined(r.code).catch(() => 0);
  return (
    <div className="flex flex-col gap-8">
      <RememberInvite code={r.code} />
      <p className="label m-0 text-gold">Stallion Marathon · Chapter I · 2027</p>
      <h1 className="display m-0 text-[clamp(44px,5vw,96px)] leading-[0.95] tracking-[-0.02em]">
        {r.name} is running for the stallion. Run with {r.name}.
      </h1>
      <p className="m-0 max-w-2xl text-xl leading-[1.45] text-ink/85">
        The first marathon in India led by a real stallion. Run the Virtual Run from anywhere in India, 1 to 7 February 2027, or join Race Day in Hyderabad on 14 March 2027.
        A portion of every entry goes to animal care.
      </p>
      {joined > 0 && (
        <p className="m-0 w-fit bg-[#f2b705] px-4 py-2 text-lg font-bold text-[#1e1146]">
          {joined} {joined === 1 ? "friend has" : "friends have"} joined {r.name} so far
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <ButtonLink href={bookHref}>Book Now</ButtonLink>
        <a href="/categories#pick-my-run" className="text-lg underline underline-offset-4">
          Not sure? Pick my run
        </a>
      </div>
    </div>
  );
}

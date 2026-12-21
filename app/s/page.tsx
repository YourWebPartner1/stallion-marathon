import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/button-link";
import { RememberSchool } from "@/components/remember-school";
import { bookHref, fromPrice, studPackages } from "@/lib/content";
import { getSchool } from "@/lib/store";

export const metadata: Metadata = {
  title: "Book with your school",
  description: "Students, parents and teachers: book your Stallion Marathon run with your school.",
  robots: { index: false, follow: true },
};

/** A school's booking link (developer guide 4.8): /s/<code>. Bookings made after opening it count for the school. */
export default function SchoolLinkPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto max-w-4xl">
          <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>{searchParams.then((q) => <SchoolLink code={String(q.code ?? "")} />)}</Suspense>
        </div>
      </section>
    </div>
  );
}

async function SchoolLink({ code }: { code: string }) {
  await connection();
  const s = await getSchool(code.toLowerCase());
  if (!s) notFound();
  const kids = studPackages.map((p) => `${p.distance} ${`₹${p.price.toLocaleString("en-IN")}`}`).join(" · ");
  return (
    <div className="flex flex-col gap-8">
      <RememberSchool code={s.code} />
      <p className="label m-0 text-gold">Stallion Marathon · Chapter I · 2027</p>
      <h1 className="display m-0 text-[clamp(40px,4.6vw,88px)] leading-[0.95] tracking-[-0.02em]">{s.name} runs for the stallion.</h1>
      <p className="m-0 max-w-2xl text-xl leading-[1.45] text-ink/85">
        Book here and it counts for {s.name}. Students, parents and teachers are all welcome.
      </p>
      <ul className="m-0 flex flex-col gap-2 pl-5 text-lg">
        <li>Under 12: the Stud kids run on Race Day, 14 March 2027 ({kids}, + GST). A parent or guardian books for the child.</li>
        <li>12 and over: Race Day 5 to 50 km from {fromPrice.race}, or the Virtual Run from anywhere in India, 1 to 7 February 2027, from {fromPrice.virtual}.</li>
        <li>Under 18: a parent or guardian gives permission when booking.</li>
      </ul>
      <div className="flex flex-wrap items-center gap-4">
        <ButtonLink href={bookHref}>Book Now</ButtonLink>
        <a href="/schools" className="text-lg underline underline-offset-4">
          About the schools programme
        </a>
      </div>
      <p className="m-0 text-base text-ink/65">Questions? Ask {s.coordinator}, your school&apos;s coordinator.</p>
    </div>
  );
}

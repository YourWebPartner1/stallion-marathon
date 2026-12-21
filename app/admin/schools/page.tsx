import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_COOKIE, isValidSession } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { coordinatorLink, schoolLink } from "@/lib/schools-groups";
import { listBookings, listSchools } from "@/lib/store";

export const metadata: Metadata = { title: "Schools", robots: { index: false, follow: false } };

const field = "mt-1 block w-full border border-ink/30 bg-transparent px-3 py-2 text-base text-ink";
const MESSAGES: Record<string, string> = {
  added: "School added. The coordinator has been emailed both links.",
  "added-nomail": "School added, but the email could not be sent. Copy the links below and send them yourself.",
  missing: "Please give the school name, the coordinator's name and a valid email.",
  signin: "Please sign in again.",
};

/** Developer guide 4.8: schools and colleges, each with a booking link and a coordinator page. */
export default function SchoolsAdminPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-24 pt-[clamp(128px,10vw,160px)]">
        <Suspense fallback={<p className="m-0">Loading…</p>}>{searchParams.then((q) => <Schools msg={String(q.msg ?? "")} fresh={String(q.code ?? "")} />)}</Suspense>
      </section>
    </div>
  );
}

async function Schools({ msg, fresh }: { msg: string; fresh: string }) {
  await connection();
  if (!isValidSession((await cookies()).get(ADMIN_COOKIE)?.value))
    return (
      <p className="m-0 text-lg">
        Please <Link href="/admin" className="underline">sign in on the admin page</Link> first.
      </p>
    );
  const [schools, rows] = await Promise.all([listSchools(), listBookings()]);
  const count = (code: string, status: string) => rows.filter((b) => b.school === code && b.status === status).length;
  const base = process.env.VERCEL === "1" ? site.url : "";
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="label m-0 text-gold">Team only</p>
          <h1 className="display m-0 text-[clamp(36px,3.4vw,64px)] leading-none">Schools and colleges</h1>
        </div>
        <Link href="/admin" className="text-base underline underline-offset-4">
          Back to bookings
        </Link>
      </div>
      {MESSAGES[msg] && (
        <p role="status" className={`m-0 px-4 py-3 text-base ${msg.startsWith("added") ? "bg-[#c6f432]/30" : "bg-[#b42318]/10 text-[#8a1c1c]"}`}>
          {MESSAGES[msg]}
        </p>
      )}

      <form method="post" action="/api/admin/schools" className="grid gap-4 border border-ink/25 p-5 sm:grid-cols-2">
        <h2 className="display m-0 text-[clamp(24px,2vw,34px)] leading-none sm:col-span-2">Add a school or college</h2>
        <label className="text-sm text-ink/70">
          School or college name
          <input name="name" required minLength={3} maxLength={120} className={field} />
        </label>
        <label className="text-sm text-ink/70">
          City
          <input name="city" maxLength={60} className={field} />
        </label>
        <label className="text-sm text-ink/70">
          Coordinator&apos;s name
          <input name="coordinator" required maxLength={100} className={field} />
        </label>
        <label className="text-sm text-ink/70">
          Coordinator&apos;s email (the links go here)
          <input name="email" type="email" required maxLength={120} className={field} />
        </label>
        <label className="text-sm text-ink/70">
          Coordinator&apos;s phone (optional)
          <input name="phone" inputMode="tel" maxLength={20} className={field} />
        </label>
        <div className="flex items-end">
          <button type="submit" className="label cursor-pointer border-0 bg-[#c6f432] px-6 py-4 text-[0.8rem] font-bold text-[#1e1146] hover:bg-[#3b1f8e] hover:text-[#f8f3fe]">
            Add and email the coordinator
          </button>
        </div>
      </form>

      {schools.length === 0 ? (
        <p className="m-0 text-lg text-ink/70">No schools yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {schools.map((s) => (
            <li key={s.code} className={`flex flex-col gap-2 border p-5 ${s.code === fresh ? "border-2 border-[#3b1f8e] bg-[#c6f432]/20" : "border-ink/25"}`}>
              <p className="m-0 text-xl font-bold">
                {s.name}
                {s.city ? `, ${s.city}` : ""}
              </p>
              <p className="m-0 text-base text-ink/70">
                {s.coordinator} · {s.email}
                {s.phone ? ` · ${s.phone}` : ""} · added {new Date(s.at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
              </p>
              <p className="m-0 text-base">
                <strong>{count(s.code, "paid")}</strong> paid · {count(s.code, "pay-later")} requests
                {s.lists?.length ? ` · ${s.lists.length} class list${s.lists.length === 1 ? "" : "s"} sent (${s.lists.reduce((n, l) => n + l.rows, 0)} students)` : ""}
              </p>
              <p className="m-0 break-all text-sm">
                Students&apos; link: <a href={schoolLink(s, base)} className="underline">{schoolLink(s, base)}</a>
              </p>
              <p className="m-0 break-all text-sm">
                Coordinator&apos;s page: <a href={coordinatorLink(s, base)} className="underline">{coordinatorLink(s, base)}</a>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

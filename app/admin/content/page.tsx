import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_COOKIE, isValidSession } from "@/lib/admin-auth";
import { faqDefaults, ngoPartnerDefaults } from "@/lib/content";
import siteSettings from "@/lib/site-settings.json";
import { getSettings } from "@/lib/store";

export const metadata: Metadata = { title: "FAQs and NGO text", robots: { index: false, follow: false } };

const MESSAGES: Record<string, [string, boolean]> = {
  saved: ["Saved. Press Publish to put the changes on the site (about 2 minutes).", true],
  nochange: ["Nothing changed.", true],
  half: ["A new question needs both the question and the answer.", false],
  badurl: ["A website must start with https:// (for example https://www.example.org).", false],
  signin: ["Please sign in again.", false],
  publishing: ["Publishing. The site updates in about 2 minutes.", true],
  nohook: ["The Publish button is not connected yet (VERCEL_DEPLOY_HOOK_URL). Ask the developer to add it.", false],
  publishwait: ["Publishing has just started. Please wait 3 minutes before pressing it again.", false],
  publishfailed: ["Publishing did not start. Please try again in a minute.", false],
};
const box = "mt-1 block w-full border border-ink/30 bg-transparent px-3 py-2 text-base leading-snug text-ink";
const ist = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

/** Developer guide 5: the team edits FAQs and NGO text without a developer. */
export default function ContentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-24 pt-[clamp(128px,10vw,160px)]">
        <Suspense fallback={<p className="m-0">Loading…</p>}>{searchParams.then((q) => <Content msg={String(q.msg ?? "")} />)}</Suspense>
      </section>
    </div>
  );
}

async function Content({ msg }: { msg: string }) {
  await connection();
  if (!isValidSession((await cookies()).get(ADMIN_COOKIE)?.value))
    return (
      <p className="m-0 text-lg">
        Please <Link href="/admin" className="underline">sign in on the admin page</Link> first.
      </p>
    );
  const saved = await getSettings();
  const live = siteSettings as { faq?: unknown; faqAdded?: unknown; ngo?: unknown };
  const same = (a: unknown, b: unknown, empty: unknown) => JSON.stringify(a ?? empty) === JSON.stringify(b ?? empty);
  const waiting = !same(saved.faq, live.faq, {}) || !same(saved.faqAdded, live.faqAdded, []) || !same(saved.ngo, live.ngo, {});
  const added = saved.faqAdded ?? [];
  const m = MESSAGES[msg];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="label m-0 text-gold">Team only</p>
          <h1 className="display m-0 text-[clamp(36px,3.4vw,64px)] leading-none">FAQs and NGO text</h1>
        </div>
        <Link href="/admin" className="text-base underline underline-offset-4">
          Back to bookings
        </Link>
      </div>
      {m && (
        <p role={m[1] ? "status" : "alert"} className={`m-0 px-4 py-3 text-base ${m[1] ? "bg-[#c6f432]/30" : "bg-[#b42318]/10 text-[#8a1c1c]"}`}>
          {m[0]}
        </p>
      )}
      <div className={`flex flex-wrap items-center justify-between gap-4 border-2 p-5 ${waiting ? "border-[#3b1f8e] bg-[#c6f432]/25" : "border-ink/20"}`}>
        <div className="flex flex-col gap-1">
          <p className="m-0 text-lg font-bold">{waiting ? "You have saved changes that are not on the site yet." : "The site shows your latest saved text."}</p>
          <p className="m-0 text-sm text-ink/60">Last published {ist(siteSettings.builtAt)}</p>
        </div>
        <form method="post" action="/api/admin/publish">
          <input type="hidden" name="from" value="content" />
          <button type="submit" className="label cursor-pointer border-0 bg-[#3b1f8e] px-6 py-4 text-[0.85rem] font-bold text-[#f8f3fe] hover:bg-[#1e1146]">
            Publish to the site
          </button>
        </form>
      </div>

      <form method="post" action="/api/admin/content" className="flex flex-col gap-12">
        <p className="m-0 text-base text-ink/75">
          Change any wording, then press Save at the bottom. Leave a box as it is to keep the site&apos;s own wording; answers that mention prices then update by
          themselves when prices change. To go back to the original, clear the box.
        </p>
        {faqDefaults.map((g, gi) => (
          <fieldset key={g.group} className="m-0 flex flex-col gap-6 border-0 p-0">
            <legend className="display mb-4 p-0 text-[clamp(26px,2.2vw,38px)] leading-none">{g.group}</legend>
            {g.items.map((item, ii) => {
              const e = saved.faq?.[item.q];
              return (
                <div key={item.q} className={`flex flex-col gap-2 border-l-4 pl-4 ${e?.hidden ? "border-[#b42318] opacity-60" : e?.q || e?.a ? "border-[#3b1f8e]" : "border-ink/15"}`}>
                  <label className="text-sm text-ink/70">
                    Question
                    <input name={`q:${gi}:${ii}`} defaultValue={e?.q || item.q} maxLength={200} className={`${box} font-semibold`} />
                  </label>
                  <label className="text-sm text-ink/70">
                    Answer
                    <textarea name={`a:${gi}:${ii}`} defaultValue={e?.a || item.a} rows={Math.min(8, Math.ceil(item.a.length / 90) + 1)} maxLength={1500} className={box} />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name={`hide:${gi}:${ii}`} defaultChecked={Boolean(e?.hidden)} className="size-5 accent-[#b42318]" />
                    Hide this question
                  </label>
                </div>
              );
            })}
          </fieldset>
        ))}

        <fieldset className="m-0 flex flex-col gap-6 border-0 p-0">
          <legend className="display mb-4 p-0 text-[clamp(26px,2.2vw,38px)] leading-none">Add questions</legend>
          {[...added, { group: "", q: "", a: "" }, { group: "", q: "", a: "" }].map((x, i) => (
            <div key={i} className="grid gap-2 border-l-4 border-ink/15 pl-4 sm:grid-cols-[200px_1fr]">
              <label className="text-sm text-ink/70">
                Section
                <select name={`newg:${i}`} defaultValue={x.group || faqDefaults[0].group} className={box}>
                  {faqDefaults.map((g) => (
                    <option key={g.group}>{g.group}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-ink/70">
                Question
                <input name={`newq:${i}`} defaultValue={x.q} maxLength={200} className={`${box} font-semibold`} />
              </label>
              <label className="text-sm text-ink/70 sm:col-start-2">
                Answer
                <textarea name={`newa:${i}`} defaultValue={x.a} rows={3} maxLength={1500} className={box} />
              </label>
              {x.q && (
                <label className="flex items-center gap-2 text-sm sm:col-start-2">
                  <input type="checkbox" name={`newdel:${i}`} className="size-5 accent-[#b42318]" />
                  Remove this question
                </label>
              )}
            </div>
          ))}
        </fieldset>

        <fieldset className="m-0 flex flex-col gap-6 border-0 p-0">
          <legend className="display mb-4 p-0 text-[clamp(26px,2.2vw,38px)] leading-none">NGO partners</legend>
          <p className="m-0 text-base text-ink/70">A new NGO needs its logo, so please send that to the developer.</p>
          {ngoPartnerDefaults.map((n, i) => {
            const e = saved.ngo?.[n.name];
            return (
              <div key={n.name} className="flex flex-col gap-2 border-l-4 border-ink/15 pl-4">
                <p className="m-0 text-lg font-bold">{n.name}</p>
                <label className="text-sm text-ink/70">
                  About them (one or two sentences)
                  <textarea name={`about:${i}`} defaultValue={e?.about || n.about} rows={3} maxLength={400} className={box} />
                </label>
                <label className="text-sm text-ink/70">
                  Website (empty = no link)
                  <input name={`url:${i}`} type="url" defaultValue={e?.url || n.url || ""} maxLength={200} placeholder="https://" className={box} />
                </label>
              </div>
            );
          })}
        </fieldset>

        <button type="submit" className="label sticky bottom-4 w-fit cursor-pointer border-0 bg-[#c6f432] px-8 py-4 text-[0.85rem] font-bold text-[#1e1146] shadow-lg hover:bg-[#3b1f8e] hover:text-[#f8f3fe]">
          Save changes
        </button>
      </form>
    </div>
  );
}

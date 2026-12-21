import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_COOKIE, isValidSession } from "@/lib/admin-auth";
import { bookingCountShowsFrom, placeLimits, showPlacesLeftBelow } from "@/lib/content";
import { placesLeft } from "@/lib/inventory";
import { GST, packages } from "@/lib/packages";
import siteSettings from "@/lib/site-settings.json";
import { getSettings } from "@/lib/store";

export const metadata: Metadata = { title: "Site settings", robots: { index: false, follow: false } };

const MESSAGES: Record<string, [string, boolean]> = {
  saved: ["Saved. Place limits and the runner counter work now. Press Publish to put new prices and the banner on the site.", true],
  nochange: ["Nothing changed.", true],
  publishing: ["Publishing. The site updates in about 2 minutes; until then the old prices stay live and keep working.", true],
  badprice: ["A price must be a whole number of rupees (for example 799).", false],
  badplaces: ["Places must be a whole number, or empty for no limit.", false],
  badnumber: ["Please use whole numbers.", false],
  nohook: ["The Publish button is not connected yet (VERCEL_DEPLOY_HOOK_URL). Ask the developer to add it.", false],
  publishwait: ["Publishing has just started. Please wait 3 minutes before pressing it again.", false],
  publishfailed: ["Publishing did not start. Please try again in a minute.", false],
  signin: ["Please sign in again.", false],
};

const input = "w-28 border border-ink/30 bg-transparent px-3 py-2 text-right text-base tabular-nums text-ink";
const ist = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

/** Developer guide 5: the team changes prices, places and the banner without a developer. */
export default function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-24 pt-[clamp(128px,10vw,160px)]">
        <Suspense fallback={<p className="m-0">Loading…</p>}>{searchParams.then((q) => <Settings msg={String(q.msg ?? "")} />)}</Suspense>
      </section>
    </div>
  );
}

async function Settings({ msg }: { msg: string }) {
  await connection();
  if (!isValidSession((await cookies()).get(ADMIN_COOKIE)?.value))
    return (
      <p className="m-0 text-lg">
        Please <Link href="/admin" className="underline">sign in on the admin page</Link> first.
      </p>
    );
  const [saved, left] = await Promise.all([getSettings(), placesLeft().catch(() => ({}) as Record<string, number>)]);
  const shown = packages.filter((p) => !p.hidden);
  const groups = [...new Set(shown.map((p) => p.group))];
  const priceWaiting = shown.filter((p) => saved.prices?.[p.id] != null && saved.prices[p.id] !== p.price);
  const bannerWaiting = (saved.banner ?? "") !== siteSettings.banner;
  const belowWaiting = (saved.showPlacesLeftBelow ?? 30) !== showPlacesLeftBelow;
  const waiting = priceWaiting.length > 0 || bannerWaiting || belowWaiting;
  const m = MESSAGES[msg];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="label m-0 text-gold">Team only</p>
          <h1 className="display m-0 text-[clamp(36px,3.4vw,64px)] leading-none">Site settings</h1>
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
          <p className="m-0 text-lg font-bold">{waiting ? "You have saved changes that are not on the site yet." : "The site shows your latest saved prices and banner."}</p>
          {waiting && (
            <p className="m-0 text-base text-ink/75">
              {priceWaiting.length > 0 && `${priceWaiting.length} price${priceWaiting.length === 1 ? "" : "s"}`}
              {priceWaiting.length > 0 && (bannerWaiting || belowWaiting) && ", "}
              {bannerWaiting && "the banner"}
              {bannerWaiting && belowWaiting && ", "}
              {belowWaiting && `"only N left" number`}. Press Publish to put them live.
            </p>
          )}
          <p className="m-0 text-sm text-ink/60">Last published {ist(siteSettings.builtAt)}</p>
        </div>
        <form method="post" action="/api/admin/publish">
          <button type="submit" className="label cursor-pointer border-0 bg-[#3b1f8e] px-6 py-4 text-[0.85rem] font-bold text-[#f8f3fe] hover:bg-[#1e1146]">
            Publish to the site
          </button>
        </form>
      </div>

      <form method="post" action="/api/admin/settings" className="flex flex-col gap-10">
        <section className="flex flex-col gap-4">
          <h2 className="display m-0 text-[clamp(26px,2.2vw,38px)] leading-none">Prices</h2>
          <p className="m-0 text-base text-ink/75">
            In rupees, before GST ({Math.round(GST * 100)}% is added at checkout). A new price is for new bookings only: people who already paid, or are paying right now,
            keep the price they started with.
          </p>
          {groups.map((g) => (
            <fieldset key={g} className="m-0 border border-ink/20 p-4">
              <legend className="label px-2 text-gold">{g}</legend>
              <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {shown
                  .filter((p) => p.group === g)
                  .map((p) => {
                    const value = saved.prices?.[p.id] ?? p.price;
                    return (
                      <label key={p.id} className="flex items-center justify-between gap-3 border-b border-ink/10 py-2 text-base">
                        <span>
                          {p.group === "Virtual Run" ? `${p.detail} (${p.name})` : p.name}
                          {value !== p.price && <span className="ml-2 bg-[#3b1f8e] px-1.5 py-0.5 text-xs font-bold text-[#f8f3fe]">site shows ₹{p.price.toLocaleString("en-IN")}</span>}
                        </span>
                        <span className="flex items-center gap-1">
                          ₹<input name={`price:${p.id}`} defaultValue={value} inputMode="numeric" required className={input} aria-label={`Price of ${p.name}`} />
                        </span>
                      </label>
                    );
                  })}
              </div>
            </fieldset>
          ))}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="display m-0 text-[clamp(26px,2.2vw,38px)] leading-none">Places</h2>
          <p className="m-0 text-base text-ink/75">How many runners each package can take. When paid places reach the number, it shows &ldquo;Sold out&rdquo;. Leave empty for no limit. Works as soon as you save.</p>
          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {Object.keys(placeLimits).map((g) => {
              const value = saved.places?.[g] !== undefined ? saved.places[g] : placeLimits[g];
              return (
                <label key={g} className="flex items-center justify-between gap-3 border-b border-ink/10 py-2 text-base">
                  <span>
                    {g}
                    {left[g] != null && <span className="ml-2 text-sm text-ink/60">{left[g]} left now</span>}
                  </span>
                  <input name={`places:${g}`} defaultValue={value ?? ""} inputMode="numeric" placeholder="no limit" className={input} aria-label={`Places for ${g}`} />
                </label>
              );
            })}
          </div>
          <label className="flex flex-wrap items-center justify-between gap-3 py-2 text-base">
            <span>Show &ldquo;Only N places left&rdquo; when places drop to (needs Publish)</span>
            <input name="showPlacesLeftBelow" defaultValue={saved.showPlacesLeftBelow ?? showPlacesLeftBelow} inputMode="numeric" className={input} />
          </label>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="display m-0 text-[clamp(26px,2.2vw,38px)] leading-none">Banner and counter</h2>
          <label className="flex flex-col gap-2 text-base">
            <span>
              Top banner message (needs Publish). Leave empty for the automatic &ldquo;Virtual Run 1–7 Feb · Race Day 14 Mar&rdquo;.
            </span>
            <input name="banner" defaultValue={saved.banner ?? ""} maxLength={90} placeholder="e.g. Early-bird prices end 31 Dec" className="border border-ink/30 bg-transparent px-3 py-3 text-base text-ink" />
          </label>
          <label className="flex flex-wrap items-center justify-between gap-3 py-2 text-base">
            <span>Show the &ldquo;runners already in&rdquo; counter on the home page from this many paid runners (works at once)</span>
            <input name="bookingCountShowsFrom" defaultValue={saved.bookingCountShowsFrom ?? bookingCountShowsFrom} inputMode="numeric" className={input} />
          </label>
        </section>

        <button type="submit" className="label w-fit cursor-pointer border-0 bg-[#c6f432] px-8 py-4 text-[0.9rem] font-bold text-[#1e1146] hover:bg-[#3b1f8e] hover:text-[#f8f3fe]">
          Save changes
        </button>
      </form>

      {saved.history?.length ? (
        <section className="flex flex-col gap-3 border-t border-ink/20 pt-8">
          <h2 className="label m-0 text-gold">Recent changes</h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-base">
            {saved.history.map((h) => (
              <li key={h.at}>
                <span className="text-ink/60">{ist(h.at)}:</span> {h.what}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

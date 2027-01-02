import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_COOKIE, isValidSession } from "@/lib/admin-auth";
import { describe, todayIST, toRule, unusableReason } from "@/lib/coupons";
import { nameWithKm, packages } from "@/lib/packages";
import { couponUses, listCoupons, storeIsLive } from "@/lib/store";

export const metadata: Metadata = {
  title: "Coupons (team)",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;
const field = "mt-1 block w-full border border-ink/30 bg-transparent px-3 py-2 text-base text-ink";

const MESSAGES: Record<string, string> = {
  created: "Coupon created.",
  updated: "Coupon updated.",
  deleted: "Coupon deleted.",
  on: "Coupon switched on.",
  off: "Coupon switched off.",
  code: "Please enter a code of at least 3 letters or numbers.",
  value: "Please enter a discount: 1 to 90 for %, or a rupee amount.",
  packages: "Please tick at least one package, or choose another 'applies to'.",
  dates: "The end date is before the start date.",
  missing: "That coupon was not found.",
  signin: "Please sign in again.",
  error: "Something went wrong. Please try again.",
};

/** The team's coupon codes: create, switch on or off, delete, and see how often each was used. */
export default function CouponsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-24 pt-[max(120px,9.44vw)]">
        <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>
          <Coupons searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}

async function Coupons({ searchParams }: { searchParams: Promise<Search> }) {
  await connection();
  const [jar, params] = await Promise.all([cookies(), searchParams]);
  if (!isValidSession(jar.get(ADMIN_COOKIE)?.value)) {
    return (
      <p className="m-0 text-lg">
        Please <Link href="/admin" className="underline">sign in</Link> first.
      </p>
    );
  }
  const list = await listCoupons();
  const uses = await couponUses(list.map((c) => c.code));
  const msg = MESSAGES[String(params.msg ?? "")] ?? "";
  const good = ["created", "updated", "deleted", "on", "off"].includes(String(params.msg ?? ""));

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="label m-0 text-gold">Team only</p>
          <h1 className="display m-0 text-[clamp(36px,3.4vw,64px)] leading-none">Coupons</h1>
        </div>
        <Link href="/admin" className="label inline-flex border border-ink/40 px-5 py-3 text-[0.8rem] text-ink no-underline hover:bg-ink hover:text-navy">
          Back to bookings
        </Link>
      </div>

      {!storeIsLive() && (
        <p role="note" className="m-0 border border-[#b42318]/40 bg-[#b42318]/10 px-4 py-3 text-sm">
          Test mode: coupons are kept in a file on this computer. On the live site they work once the Upstash database is connected.
        </p>
      )}
      {msg && (
        <p role="status" className={`m-0 px-4 py-3 text-sm ${good ? "bg-[#c6f432] text-[#1e1146]" : "bg-[#b42318]/10 text-[#8a1c1c]"}`}>
          {msg}
          {params.code ? ` (${params.code})` : ""}
        </p>
      )}

      <div>
        <h2 className="label m-0 mb-3 text-gold">Your coupons</h2>
        {list.length === 0 ? (
          <p className="m-0 border border-ink/15 p-6 text-ink/70">No coupons yet. Create the first one below.</p>
        ) : (
          <div className="flex flex-col border-t border-ink/20">
            {list.map((c) => {
              const used = uses[c.code] ?? 0;
              const why = unusableReason(c, used);
              return (
                <div key={c.code} className="grid gap-3 border-b border-ink/15 py-4 md:grid-cols-[180px_1fr_auto] md:items-center">
                  <div>
                    <p className="m-0 font-mono text-lg font-semibold tracking-wide">{c.code}</p>
                    <p className={`label m-0 mt-1 w-fit px-2 py-0.5 text-[0.65rem] ${why ? "bg-ink/10 text-ink/70" : "bg-[#c6f432] text-[#1e1146]"}`}>{why ? why.replace(/^This code (is |has )?/, "").replace(/\.$/, "") : "Live"}</p>
                  </div>
                  <div className="text-sm leading-[1.5]">
                    <p className="m-0 text-base">
                      {c.label}: <strong>{describe(toRule(c))}</strong>
                    </p>
                    <p className="m-0 text-ink/60">
                      {c.scope === "packages" ? `Packages: ${c.packages.map((id) => packages.find((p) => p.id === id)?.name ?? id).join(", ")} · ` : ""}
                      {c.startsOn || c.endsOn ? `${c.startsOn ?? "now"} to ${c.endsOn ?? "no end"} · ` : "No date limit · "}
                      Used {used}
                      {c.maxUses ? ` of ${c.maxUses}` : ""} times
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <form method="post" action="/api/admin/coupons">
                      <input type="hidden" name="action" value="toggle" />
                      <input type="hidden" name="code" value={c.code} />
                      <button type="submit" className="label cursor-pointer border border-ink/40 bg-transparent px-4 py-2 text-[0.75rem] text-ink hover:bg-ink hover:text-navy">
                        {c.active ? "Switch off" : "Switch on"}
                      </button>
                    </form>
                    <form method="post" action="/api/admin/coupons">
                      <input type="hidden" name="action" value="delete" />
                      <input type="hidden" name="code" value={c.code} />
                      <button type="submit" className="label cursor-pointer border border-[#b42318]/50 bg-transparent px-4 py-2 text-[0.75rem] text-[#8a1c1c] hover:bg-[#b42318] hover:text-white">
                        Delete
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <form method="post" action="/api/admin/coupons" className="flex flex-col gap-5 border border-ink/20 p-6">
        <input type="hidden" name="action" value="save" />
        <div>
          <h2 className="display m-0 text-[clamp(24px,2vw,34px)] leading-none">Create a coupon</h2>
          <p className="m-0 mt-2 text-sm text-ink/60">Using an existing code replaces that coupon. The discount comes off each eligible runner&rsquo;s package price; GST is charged on what remains.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm text-ink/70">
            Code (letters and numbers)
            <input name="code" required minLength={3} maxLength={24} pattern="[A-Za-z0-9\-]{3,24}" placeholder="EARLYBIRD" className={`${field} font-mono uppercase`} />
          </label>
          <label className="text-sm text-ink/70">
            Name shown to runners
            <input name="label" maxLength={60} placeholder="Early bird" className={field} />
          </label>
          <label className="text-sm text-ink/70">
            Discount type
            <select name="type" defaultValue="percent" className={field}>
              <option value="percent">% off</option>
              <option value="flat">₹ off each runner</option>
            </select>
          </label>
          <label className="text-sm text-ink/70">
            Discount (number)
            <input name="value" type="number" required min={1} max={50000} placeholder="20" className={field} />
          </label>
          <label className="text-sm text-ink/70">
            Applies to
            <select name="scope" defaultValue="all" className={field}>
              <option value="all">Every package</option>
              <option value="virtual">Virtual Run only</option>
              <option value="official">Race Day only</option>
              <option value="packages">Only the packages ticked below</option>
            </select>
          </label>
          <label className="text-sm text-ink/70">
            Starts on (optional)
            <input name="startsOn" type="date" defaultValue={todayIST()} className={field} />
          </label>
          <label className="text-sm text-ink/70">
            Ends on (optional)
            <input name="endsOn" type="date" className={field} />
          </label>
          <label className="text-sm text-ink/70">
            Limit: paid bookings (optional)
            <input name="maxUses" type="number" min={1} placeholder="No limit" className={field} />
          </label>
        </div>
        <details className="text-sm">
          <summary className="cursor-pointer text-ink/70">Choose packages (for &ldquo;Only the packages ticked below&rdquo;)</summary>
          <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((p) => (
              <label key={p.id} className="flex items-center gap-2">
                <input type="checkbox" name="packages" value={p.id} className="size-4 accent-[#3b1f8e]" />
                {p.chapter === "virtual" ? "Virtual" : "Race"} · {nameWithKm(p)}
              </label>
            ))}
          </div>
        </details>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked className="size-4 accent-[#3b1f8e]" />
          Switched on (runners can use it now)
        </label>
        <button type="submit" className="label w-fit cursor-pointer border-0 bg-[#c6f432] px-6 py-4 text-[0.8rem] font-bold text-[#1e1146] hover:bg-[#3b1f8e] hover:text-[#f8f3fe]">
          Save coupon
        </button>
      </form>
    </div>
  );
}

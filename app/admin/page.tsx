import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ADMIN_COOKIE, adminIsSetUp, isValidSession } from "@/lib/admin-auth";
import { checkinUrl } from "@/lib/checkin";
import { applyFilter, deliveryLabel, istDate, packageLabel, possibleDoubles, readFilter, statusLabel, summarise, type BookingFilter } from "@/lib/admin-bookings";
import { nameWithKm, packages } from "@/lib/packages";
import { ADD_ON_PRICE } from "@/lib/package-logic";
import { listBookings, storeIsLive } from "@/lib/store";

export const metadata: Metadata = {
  title: "Bookings (team)",
  robots: { index: false, follow: false },
};

type Search = Record<string, string | string[] | undefined>;
const PER_PAGE = 100;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const field = "mt-1 block w-full border border-ink/30 bg-transparent px-3 py-2 text-base text-ink";

/** The team's bookings page: password login, then every booking with search, filters and a CSV download. */
export default function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-24 pt-[max(120px,9.44vw)]">
        <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>
          <Admin searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}

async function Admin({ searchParams }: { searchParams: Promise<Search> }) {
  // Rendered fresh on every visit (it reads the clock to check the session), never prerendered.
  await connection();
  const [jar, params] = await Promise.all([cookies(), searchParams]);
  if (!isValidSession(jar.get(ADMIN_COOKIE)?.value)) return <Login error={String(params.error ?? "")} />;

  const filter = readFilter(params);
  const deleted = typeof params.deleted === "string" ? params.deleted.slice(0, 40) : "";
  const deletedOk = Boolean(deleted) && !["unconfirmed", "none", "failed"].includes(deleted);
  const refund = typeof params.refund === "string" ? params.refund : "";
  const refundOrder = typeof params.order === "string" ? params.order.slice(0, 60) : "";
  const delivery = typeof params.delivery === "string" ? params.delivery : "";
  const all = await listBookings();
  const doubles = possibleDoubles(all);
  const shown = applyFilter(all, filter);
  const totals = summarise(all);
  const page = Math.max(1, Number(params.page) || 1);
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const rows = shown.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const qs = (f: Partial<BookingFilter> & { page?: number }) => {
    const p = new URLSearchParams();
    const m = { ...filter, ...f };
    for (const [k, v] of Object.entries(m)) if (v) p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : "";
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="label m-0 text-gold">Team only</p>
          <h1 className="display m-0 text-[clamp(36px,3.4vw,64px)] leading-none">Bookings</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/coupons" className="label inline-flex border border-ink/40 px-5 py-3 text-[0.8rem] text-ink no-underline hover:bg-ink hover:text-navy">
            Coupons
          </Link>
          <Link href="/admin/workshops" className="label inline-flex border border-ink/40 px-5 py-3 text-[0.8rem] text-ink no-underline hover:bg-ink hover:text-navy">
            Workshop seats
          </Link>
          <Link href="/admin/results" className="label inline-flex border border-ink/40 px-5 py-3 text-[0.8rem] text-ink no-underline hover:bg-ink hover:text-navy">
            Virtual results
          </Link>
          <Link href="/admin/settings" className="label inline-flex border border-ink/40 px-5 py-3 text-[0.8rem] text-ink no-underline hover:bg-ink hover:text-navy">
            Prices &amp; settings
          </Link>
          <Link href="/admin/content" className="label inline-flex border border-ink/40 px-5 py-3 text-[0.8rem] text-ink no-underline hover:bg-ink hover:text-navy">
            FAQs &amp; NGO text
          </Link>
          <Link href="/admin/schools" className="label inline-flex border border-ink/40 px-5 py-3 text-[0.8rem] text-ink no-underline hover:bg-ink hover:text-navy">
            Schools
          </Link>
          <a href="/admin/master" className="label inline-flex bg-[#3b1f8e] px-5 py-3 text-[0.8rem] font-bold text-[#f8f3fe] no-underline hover:bg-[#1e1146]">
            Master sheet (Excel)
          </a>
          <a href={`/admin/export${qs({ page: undefined })}`} className="label inline-flex bg-[#c6f432] px-5 py-3 text-[0.8rem] font-bold text-[#1e1146] no-underline hover:bg-[#3b1f8e] hover:text-[#f8f3fe]">
            Download CSV ({shown.length})
          </a>
          <form method="post" action="/api/admin/logout">
            <button type="submit" className="label cursor-pointer border border-ink/40 bg-transparent px-5 py-3 text-[0.8rem] text-ink hover:bg-ink hover:text-navy">
              Sign out
            </button>
          </form>
        </div>
      </div>

      {deleted && (
        <p role="status" className={`m-0 px-4 py-3 text-sm ${deletedOk ? "bg-[#c6f432]/30" : "border border-[#b42318]/40 bg-[#b42318]/10"}`}>
          {deleted === "unconfirmed"
            ? "Nothing was deleted: tick the box to confirm, then press Delete booking."
            : deleted === "none"
              ? "That booking was not found; it may have been deleted already."
              : deleted === "failed"
                ? "The booking could not be deleted. Please try again."
                : `Booking ${deleted} was deleted.`}
        </p>
      )}

      {refund && (
        <p role="status" className={`m-0 px-4 py-3 text-sm ${refund === "full" || refund === "partial" ? "bg-[#c6f432]/30" : "border border-[#b42318]/40 bg-[#b42318]/10"}`}>
          {refund === "full"
            ? `Booking ${refundOrder} is marked Refunded (Cashfree confirms the full refund). Its bib numbers were freed.`
            : refund === "partial"
              ? `Cashfree shows a partial refund for ${refundOrder}. It is noted on the booking, which stays paid.`
              : refund === "none"
                ? `Cashfree shows no completed refund for ${refundOrder} yet. Refund it in the Cashfree dashboard first (a refund can take a few minutes to complete), then try again.`
                : refund === "unconfirmed"
                  ? "Nothing changed: tick the box to confirm, then press Mark as refunded."
                  : refund === "no-keys"
                    ? "Online payment is not switched on, so Cashfree cannot be checked."
                    : "The refund could not be checked just now. Please try again."}
        </p>
      )}

      {delivery && (
        <p role="status" className={`m-0 px-4 py-3 text-sm ${delivery === "none" ? "border border-[#b42318]/40 bg-[#b42318]/10" : "bg-[#c6f432]/30"}`}>
          {delivery === "emailed"
            ? `Delivery saved for ${refundOrder}, and the runner was emailed the tracking details.`
            : delivery === "saved"
              ? `Delivery saved for ${refundOrder}.`
              : "Nothing changed: that booking has no kit to send."}
        </p>
      )}

      {doubles.size > 0 && (
        <p role="note" className="m-0 border border-[#b42318]/40 bg-[#b42318]/10 px-4 py-3 text-sm">
          {doubles.size} paid bookings look like double payments (same phone and package within 24 hours). They are marked &ldquo;Check&rdquo; below:
          if a runner paid twice, refund one in the Cashfree dashboard, then press Mark as refunded on it.
        </p>
      )}

      {!storeIsLive() && (
        <p role="note" className="m-0 border border-[#b42318]/40 bg-[#b42318]/10 px-4 py-3 text-sm">
          Test mode: bookings are kept in a file on this computer. On the live site, connect the Upstash database in Vercel so bookings are stored safely.
        </p>
      )}

      <dl className="m-0 grid grid-cols-2 gap-px bg-ink/15 p-px md:grid-cols-3 xl:grid-cols-6">
        {(
          [
            ["Paid bookings", String(totals.paid)],
            ["Collected (incl. GST)", rupees(totals.revenue)],
            ["GST in that", rupees(totals.gst)],
            ["Virtual Run · Race Day", `${totals.virtual} · ${totals.official}`],
            ["WhatsApp requests", String(totals.payLater)],
            ["Refunds", totals.refunds || totals.refundedAmount ? `${totals.refunds} · ${rupees(totals.refundedAmount)}` : "0"],
            ["Coupon discounts given", rupees(totals.discounts)],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="bg-navy p-4">
            <dt className="text-sm text-ink/60">{k}</dt>
            <dd className="m-0 mt-1 text-2xl font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      {totals.byPkg.length > 0 && (
        <p className="m-0 text-sm leading-[1.6] text-ink/70">
          <span className="text-ink/50">Paid by package: </span>
          {totals.byPkg.map((p) => `${p.name}: ${p.count}`).join(", ")}
        </p>
      )}

      <form method="get" action="/admin" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1.5fr_auto] lg:items-end">
        <label className="text-sm text-ink/70">
          Search name, phone, email, booking or payment ID
          <input name="q" defaultValue={filter.q} className={field} />
        </label>
        <label className="text-sm text-ink/70">
          Status
          <select name="status" defaultValue={filter.status} className={field}>
            <option value="">All</option>
            <option value="paid">Paid</option>
            <option value="pay-later">WhatsApp request</option>
            <option value="refunded">Refunded</option>
          </select>
        </label>
        <label className="text-sm text-ink/70">
          Chapter
          <select name="chapter" defaultValue={filter.chapter} className={field}>
            <option value="">Both</option>
            <option value="virtual">Virtual Run</option>
            <option value="official">Race Day</option>
          </select>
        </label>
        <label className="text-sm text-ink/70">
          Kit delivery
          <select name="delivery" defaultValue={filter.delivery} className={field}>
            <option value="">Any</option>
            <option value="todo">To send (incl. packed)</option>
            <option value="packed">Packed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
          </select>
        </label>
        <label className="text-sm text-ink/70">
          Package
          <select name="pkg" defaultValue={filter.pkg} className={field}>
            <option value="">All packages</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.chapter === "virtual" ? "Virtual" : "Race"} · {nameWithKm(p)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" className="label cursor-pointer border-0 bg-[#3b1f8e] px-5 py-3 text-[0.8rem] text-[#f8f3fe]">
            Apply
          </button>
          <Link href="/admin" className="label inline-flex items-center border border-ink/30 px-4 py-3 text-[0.8rem] text-ink no-underline">
            Clear
          </Link>
        </div>
      </form>

      <p className="m-0 text-sm text-ink/60">
        {shown.length} of {all.length} bookings{pages > 1 ? ` · page ${page} of ${pages}` : ""}. Click a row for the full details.
      </p>

      {rows.length === 0 ? (
        <p className="m-0 border border-ink/15 p-8 text-center text-lg text-ink/70">No bookings{all.length ? " match these filters" : " yet"}.</p>
      ) : (
        <div className="flex flex-col border-t border-ink/20">
          {rows.map((b) => (
            <details key={b.orderId} className="group border-b border-ink/15">
              <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] gap-x-4 gap-y-1 py-3 hover:bg-ink/5 md:grid-cols-[150px_100px_1.2fr_1.4fr_130px_100px] md:items-center">
                <span className="text-sm text-ink/60 md:order-none">{istDate(b.at)}</span>
                <span className="flex flex-wrap items-center gap-1">
                  <span
                    className={`label w-fit px-2 py-1 text-[0.7rem] ${b.status === "paid" ? "bg-[#c6f432] text-[#1e1146]" : b.status === "refunded" ? "bg-[#b42318]/15 text-[#8a1c1c]" : "bg-ink/10 text-ink"}`}
                  >
                    {statusLabel(b)}
                  </span>
                  {doubles.has(b.orderId) && <span className="label w-fit bg-[#b42318] px-2 py-1 text-[0.7rem] text-[#f8f3fe]">Check</span>}
                  {b.detailsDue && <span className="label w-fit bg-[#f2b705] px-2 py-1 text-[0.7rem] text-[#1e1146]">Details pending</span>}
                  {deliveryLabel(b) && <span className="label w-fit border border-ink/30 px-2 py-1 text-[0.7rem] text-ink/80">{deliveryLabel(b).replace(/ \(.*\)$/, "")}</span>}
                </span>
                <span className="font-semibold">
                  {b.runner}
                  {b.guardian ? <span className="font-normal text-ink/60"> (parent: {b.guardian})</span> : null}
                  {b.group ? <span className="block text-xs font-normal text-ink/60">{b.group}</span> : null}
                </span>
                <span className="text-sm">
                  {packageLabel(b)} <span className="text-ink/60">· {b.chapter === "virtual" ? "Virtual" : "Race Day"}</span>
                  {b.bib ? <span className="block text-xs text-ink/60">BIB {b.bib}</span> : null}
                </span>
                <span className="text-sm tabular-nums">{b.phone}</span>
                <span className="text-right font-semibold tabular-nums">{rupees(b.total)}</span>
              </summary>
              <dl className="m-0 grid gap-x-8 gap-y-2 pb-5 pl-0 text-sm sm:grid-cols-2 md:pl-[150px]">
                {(
                  [
                    ["Booking", b.ref],
                    ["BIB number", b.bib ? String(b.bib) : undefined],
                    ["Order ID", b.status === "paid" ? (b.order ?? b.orderId) : "-"],
                    ["Group", b.group],
                    ["Email", b.email],
                    ["Date of birth, gender", b.born],
                    ["City", b.city],
                    ["T-shirt", b.tshirt],
                    ["Race distance", b.distance],
                    ["Shorts", b.shorts],
                    ["Workshops", b.workshops?.join(", ")],
                    ["Extra workshops", b.addOn ? `${Number(b.addOn)} × ${rupees(ADD_ON_PRICE)} + GST` : undefined],
                    ["Workshop: online or in person", b.attend],
                    ["Pick-up and drop", b.pickup],
                    ["Health check", b.health],
                    ["Company and GSTIN", b.gstin],
                    ["Delivery address", b.address],
                    ["Kit delivery", deliveryLabel(b) ? `${deliveryLabel(b)}${b.delivery?.courier ? ` · ${b.delivery.courier}` : ""}${b.delivery?.tracking ? ` · ${b.delivery.tracking}` : ""}` : undefined],
                    ["Emergency contact", b.emergency],
                    ["Organisation and notes", b.extra],
                    ["Amount", `${rupees(b.price)}${b.discount ? ` - ${rupees(b.discount)} (${b.coupon})` : ""}${b.addOn ? ` + workshops ${rupees(Number(b.addOn) * ADD_ON_PRICE)}` : ""} + GST ${rupees(b.gst)} = ${rupees(b.total)}`],
                    ["Payment", b.status === "pay-later" ? "Not paid yet (WhatsApp request)" : `${b.method ?? ""} · ${b.paymentId ?? ""}`],
                    ["Refund", b.refunded ? `${rupees(b.refunded)} on ${b.refundedAt ? istDate(b.refundedAt) : ""}${b.status === "refunded" ? "" : " (partial)"}` : undefined],
                    ["Possible double payment", doubles.has(b.orderId) ? "Same phone and package paid in another order within 24 hours. Check, and refund one if the runner paid twice." : undefined],
                    [
                      "Runner details",
                      b.detailsDue
                        ? b.status === "paid"
                          ? `Not filled yet. Forward this link on WhatsApp: ${checkinUrl(b.order ?? b.orderId)}`
                          : "Not filled yet (collect them on WhatsApp)"
                        : b.detailsAt
                          ? `Filled on ${istDate(b.detailsAt)}`
                          : undefined,
                    ],
                  ] as [string, string | undefined][]
                )
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[140px_1fr] gap-3">
                      <dt className="text-ink/60">{k}</dt>
                      <dd className="m-0 [overflow-wrap:anywhere]">{v}</dd>
                    </div>
                  ))}
                {b.status === "paid" && (
                  <div className="flex gap-4 sm:col-span-2">
                    <a href={`/booking?order=${encodeURIComponent(b.order ?? b.orderId)}`} target="_blank" rel="noopener noreferrer" className="underline">
                      Booking page
                    </a>
                    <a href={`/booking/receipt?order=${encodeURIComponent(b.order ?? b.orderId)}`} target="_blank" rel="noopener noreferrer" className="underline">
                      Receipt (PDF)
                    </a>
                  </div>
                )}
                {deliveryLabel(b) && (
                  <form method="post" action="/api/admin/bookings/delivery" className="mt-2 grid gap-3 border-t border-ink/15 pt-4 sm:col-span-2 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
                    <input type="hidden" name="row" value={b.orderId} />
                    <label className="text-sm text-ink/70">
                      Kit
                      <select name="status" defaultValue={b.delivery?.status ?? ""} className={field}>
                        <option value="">To send</option>
                        <option value="packed">Packed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                      </select>
                    </label>
                    <label className="text-sm text-ink/70">
                      Courier
                      <input name="courier" defaultValue={b.delivery?.courier ?? ""} maxLength={60} placeholder="e.g. India Post" className={field} />
                    </label>
                    <label className="text-sm text-ink/70">
                      Tracking number or link
                      <input name="tracking" defaultValue={b.delivery?.tracking ?? ""} maxLength={200} className={field} />
                    </label>
                    <button type="submit" className="label cursor-pointer border border-ink/40 bg-transparent px-4 py-3 text-[0.75rem] text-ink hover:bg-ink hover:text-navy">
                      Save
                    </button>
                    {b.delivery?.status !== "shipped" && b.delivery?.status !== "delivered" && (
                      <label className="flex items-center gap-2 text-sm text-ink/80 sm:col-span-4">
                        <input type="checkbox" name="notify" defaultChecked className="size-5 accent-[#3b1f8e]" />
                        When marked Shipped, email the runner the courier and tracking
                      </label>
                    )}
                  </form>
                )}
                {b.status === "paid" && (
                  <form method="post" action="/api/admin/bookings/refund" className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-ink/15 pt-4 sm:col-span-2">
                    <input type="hidden" name="order" value={b.order ?? b.orderId} />
                    <label className="flex items-center gap-2 text-sm text-ink/80">
                      <input type="checkbox" name="confirm" required className="size-5 accent-[#3b1f8e]" />
                      I refunded this in the Cashfree dashboard
                    </label>
                    <button type="submit" className="label cursor-pointer border border-ink/40 bg-transparent px-4 py-2 text-[0.75rem] text-ink hover:bg-ink hover:text-navy">
                      Mark as refunded
                    </button>
                    <span className="w-full text-xs text-ink/60">
                      This does not move money: refund in Cashfree first. The site then checks Cashfree and marks the booking Refunded{b.group ? " (every runner in it)" : ""}, freeing the bib.
                    </span>
                  </form>
                )}
                {/* For test or duplicate bookings. A real payment stays in Cashfree and is refunded there. */}
                <form method="post" action="/api/admin/bookings/delete" className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-ink/15 pt-4 sm:col-span-2">
                  <input type="hidden" name="order" value={b.order ?? b.orderId} />
                  <label className="flex items-center gap-2 text-sm text-ink/80">
                    <input type="checkbox" name="confirm" required className="size-5 accent-[#b42318]" />
                    Yes, delete this booking{b.group ? " and every runner in it" : ""} for good
                  </label>
                  <button type="submit" className="label cursor-pointer border border-[#b42318] bg-transparent px-4 py-2 text-[0.75rem] text-[#b42318] hover:bg-[#b42318] hover:text-[#f8f3fe]">
                    Delete booking
                  </button>
                  {b.status === "paid" && (
                    <span className="w-full text-xs text-ink/60">This only removes it from this list and the master sheet. The money stays in Cashfree; refund it there if needed.</span>
                  )}
                </form>
              </dl>
            </details>
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex flex-wrap gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={`/admin${qs({ page: n })}`}
              aria-current={n === page ? "page" : undefined}
              className={`border px-3 py-1 text-sm no-underline ${n === page ? "border-ink bg-ink text-navy" : "border-ink/30 text-ink"}`}
            >
              {n}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

function Login({ error }: { error: string }) {
  const message =
    error === "wrong"
      ? "That password is not right."
      : error === "wait"
        ? "Too many tries. Please wait 15 minutes."
        : error === "setup" || !adminIsSetUp()
          ? "The admin password is not set up yet (ADMIN_PASSWORD, at least 8 characters)."
          : "";
  return (
    <form method="post" action="/api/admin/login" className="mx-auto flex max-w-md flex-col gap-5 border-t border-ink/25 pt-8">
      <p className="label m-0 text-gold">Team only</p>
      <h1 className="display m-0 text-[clamp(32px,3vw,52px)] leading-none">Bookings</h1>
      <label className="text-sm text-ink/70">
        Admin password
        <input type="password" name="password" required autoComplete="current-password" className={field} />
      </label>
      {message && (
        <p role="alert" className="m-0 bg-[#b42318]/10 px-3 py-2 text-sm text-[#8a1c1c]">
          {message}
        </p>
      )}
      <button type="submit" className="label cursor-pointer border-0 bg-[#c6f432] px-6 py-4 text-[0.8rem] font-bold text-[#1e1146] hover:bg-[#3b1f8e] hover:text-[#f8f3fe]">
        Sign in
      </button>
    </form>
  );
}

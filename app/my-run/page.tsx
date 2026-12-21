import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { MyRunLogin } from "@/components/my-run-login";
import { ResultForm } from "@/components/result-form";
import { checkinUrl } from "@/lib/checkin";
import { site, virtualSubmitBy } from "@/lib/content";
import { priceOf } from "@/lib/packages";
import { friendsJoined, referrerFor } from "@/lib/referrals";
import { bookingsFor, horsepower, resultsWindow } from "@/lib/results";
import { RUNNER_COOKIE, runnerFromSession } from "@/lib/runner-auth";
import { getResult, listWall, type BookingRecord, type RunResult } from "@/lib/store";

export const metadata: Metadata = {
  title: "My Run",
  description: "See your Stallion Marathon booking, send your Virtual Run result and download your certificate.",
  robots: { index: false, follow: false },
};

const btn =
  "cta inline-flex min-h-12 items-center justify-center bg-[#f2b705] px-5 py-3 text-[0.95rem] text-[#1e1146] no-underline transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe]";
const btn2 =
  "inline-flex min-h-12 items-center justify-center border border-ink/40 px-5 py-3 text-[0.95rem] font-semibold text-ink no-underline transition-colors hover:bg-ink hover:text-navy";

/**
 * My Run (developer guide 4.13): the runner's own page. Sign in with the email
 * or phone used to book (a link is emailed), then see each booking, send the
 * Virtual Run result, and download the receipt, certificate and share card.
 */
export default function MyRunPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto max-w-4xl">
          <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>{searchParams.then((q) => <MyRun expired={q.expired === "1"} />)}</Suspense>
        </div>
      </section>
    </div>
  );
}

async function MyRun({ expired }: { expired: boolean }) {
  await connection();
  const email = runnerFromSession((await cookies()).get(RUNNER_COOKIE)?.value);
  if (!email)
    return (
      <div className="flex flex-col gap-6">
        <p className="label m-0 text-gold">Stallion Marathon · Chapter I</p>
        <h1 className="display m-0 text-[clamp(44px,4.4vw,80px)] leading-none tracking-[-0.02em]">My Run</h1>
        <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
          See your booking, send your Virtual Run result and download your certificate. Type the email or phone number you booked with, and we will email you a sign-in link.
        </p>
        {expired && (
          <p role="alert" className="m-0 bg-[#b42318]/10 px-4 py-3 text-base text-[#8a1c1c]">
            That sign-in link has expired or does not work. Please ask for a new one.
          </p>
        )}
        <MyRunLogin />
      </div>
    );

  const rows = await bookingsFor(email);
  const results = new Map<string, RunResult | null>(await Promise.all(rows.map(async (b) => [b.orderId, b.chapter === "virtual" ? await getResult(b.orderId) : null] as const)));
  const name = (rows[0]?.guardian || rows[0]?.runner || "").split(" ")[0];
  const win = resultsWindow();
  const invite = rows.length
    ? await referrerFor(email, rows[0].guardian || rows[0].runner)
        .then(async (r) => ({ code: r.code, joined: await friendsJoined(r.code).catch(() => 0) }))
        .catch(() => null)
    : null;
  const wallRows = new Set((await listWall().catch(() => [])).filter((w) => w.email === email).map((w) => w.rowId));

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <p className="label m-0 text-gold">My Run</p>
          <h1 className="display m-0 text-[clamp(40px,4vw,72px)] leading-none tracking-[-0.02em]">{name ? `Hi, ${name}.` : "Your bookings"}</h1>
          <p className="m-0 text-base text-ink/60">Signed in as {email}</p>
        </div>
        <form action="/api/my-run/logout" method="post">
          <button type="submit" className="cursor-pointer border-0 bg-transparent p-0 text-base text-ink/70 underline underline-offset-4">
            Sign out
          </button>
        </form>
      </div>

      {invite && (
        <div className="flex flex-col gap-3 border-2 border-[#3b1f8e] p-5 sm:p-8">
          <h2 className="display m-0 text-[clamp(26px,2.4vw,40px)] leading-none">Bring your friends</h2>
          <p className="m-0 text-base text-ink/80">
            Your own invite page. Share it: everyone who books through it counts as running with you.
            {invite.joined > 0 ? ` ${invite.joined} ${invite.joined === 1 ? "friend has" : "friends have"} joined so far.` : ""}
          </p>
          <p className="m-0 break-all text-lg font-semibold">
            <a href={`/r/${invite.code}`} className="underline underline-offset-4">
              {site.url.replace(/^https?:\/\//, "")}/r/{invite.code}
            </a>
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(`I'm running the Stallion Marathon, the first marathon led by a stallion. Run with me: ${site.url}/r/${invite.code}`)}`} target="_blank" rel="noopener noreferrer" className={btn2}>
              Share on WhatsApp
            </a>
            <a href="/leaderboard" className={btn2}>
              Team leaderboard
            </a>
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <p className="m-0 text-lg">
          We could not find a paid booking for {email}. Booked with another email? Sign out and try that one, or WhatsApp {site.whatsappDisplay}.
        </p>
      ) : (
        rows.map((b) => <BookingCard key={b.orderId} b={b} result={results.get(b.orderId) ?? null} win={win} onWall={wallRows.has(b.orderId)} />)
      )}
    </div>
  );
}

function BookingCard({ b, result, win, onWall }: { b: BookingRecord; result: RunResult | null; win: ReturnType<typeof resultsWindow>; onWall: boolean }) {
  const pkg = priceOf(b.pkgId)?.pkg;
  const order = b.order ?? b.orderId.split("#")[0];
  const virtual = b.chapter === "virtual";
  const title = virtual ? `${pkg?.name ?? b.pkgName} · ${pkg?.detail ?? ""}` : pkg?.name ?? b.pkgName;
  return (
    <article id={b.orderId} className="flex flex-col gap-6 border-2 border-[#3b1f8e]/30 p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="label m-0 text-gold">{virtual ? "Virtual Run · 1 to 7 February 2027" : "Race Day · 14 March 2027"}</p>
          <h2 className="display m-0 text-[clamp(28px,2.6vw,44px)] leading-[1.05]">{title}</h2>
          <p className="m-0 text-base text-ink/70">
            {b.runner} · Booking {b.ref}
            {b.bib ? ` · BIB ${b.bib}` : ""}
          </p>
        </div>
        <span className="bg-[#f2b705] px-3 py-1 text-sm font-bold uppercase tracking-wide text-[#1e1146]">Paid</span>
      </div>

      {b.detailsDue && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-[#3b1f8e] bg-[#f2b705]/25 p-4">
          <p className="m-0 text-base font-semibold">Your details are still missing (date of birth, T-shirt, emergency contact).</p>
          <a href={checkinUrl(order)} className={btn}>
            Complete your details
          </a>
        </div>
      )}

      {pkg?.address && (
        // Developer guide 5: delivery status on the runner's booking.
        <p className="m-0 text-base">
          <span className="font-semibold">{virtual ? "Your kit" : "Your BIB"}: </span>
          {!b.delivery
            ? "We'll post it to your address before the run, and email you the tracking."
            : b.delivery.status === "packed"
              ? "Packed and ready to post."
              : b.delivery.status === "shipped"
                ? <>
                    On its way{b.delivery.courier ? ` by ${b.delivery.courier}` : ""}
                    {b.delivery.tracking ? (
                      /^https:\/\//.test(b.delivery.tracking) ? (
                        <>
                          {" · "}
                          <a href={b.delivery.tracking} target="_blank" rel="noopener noreferrer" className="underline">
                            Track it
                          </a>
                        </>
                      ) : (
                        ` · tracking ${b.delivery.tracking}`
                      )
                    ) : null}
                  </>
                : "Delivered."}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <a href={`/booking?order=${encodeURIComponent(order)}`} className={btn2}>
          View booking
        </a>
        <a href={`/booking/receipt?order=${encodeURIComponent(order)}&download=1`} className={btn2}>
          Receipt (PDF)
        </a>
        <a href={`/calendar?run=${virtual ? "virtual" : "race"}`} className={btn2}>
          Add to calendar
        </a>
        <a href={`/share-card?run=${virtual ? "virtual" : "race"}&download=1`} className={btn2}>
          Share card
        </a>
        <a href={`/my-run/id-card?row=${encodeURIComponent(b.orderId)}&download=1`} className={btn2}>
          My Stallion ID
        </a>
      </div>

      {virtual && <ResultBlock rowId={b.orderId} result={result} win={win} />}

      {!pkg?.kid && (
        <form action="/api/my-run/wall" method="post" className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/20 pt-5">
          <input type="hidden" name="row" value={b.orderId} />
          <input type="hidden" name="on" value={onWall ? "0" : "1"} />
          <p className="m-0 text-base">
            {onWall ? "Your name is on the " : "Put your first name on the "}
            <a href="/wall" className="underline underline-offset-4">
              Wall of Hoofprints
            </a>
            {onWall ? "." : "? Only your first name, surname initial and city show."}
          </p>
          <button type="submit" className={`${btn2} cursor-pointer bg-transparent`}>
            {onWall ? "Take my name off" : "Add my name"}
          </button>
        </form>
      )}
    </article>
  );
}

function ResultBlock({ rowId, result, win }: { rowId: string; result: RunResult | null; win: ReturnType<typeof resultsWindow> }) {
  const canSend = win === "open" && result?.status !== "approved";
  const hp = result?.status === "approved" ? horsepower(result.distance, result.time) : null;
  return (
    <div className="flex flex-col gap-4 border-t border-ink/20 pt-6">
      <h3 className="label m-0 text-gold">Your result</h3>
      {result?.status === "approved" ? (
        <div className="flex flex-col gap-3">
          <p className="m-0 text-lg">
            <span className="mr-2 bg-[#f2b705] px-2 py-0.5 text-sm font-bold uppercase text-[#1e1146]">✓ Approved</span>
            {result.distance} in <strong>{result.time}</strong>
          </p>
          {hp != null && (
            <p className="m-0 text-lg">
              Your horsepower: <strong className="text-[1.6em] text-[#3b1f8e]">{hp} HP</strong>{" "}
              <span className="text-base text-ink/60">(your average speed in km/h, times ten)</span>
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <a href={`/my-run/certificate?row=${encodeURIComponent(rowId)}`} className={btn}>
              Download my certificate
            </a>
            {hp != null && (
              <a href={`/my-run/hp-card?row=${encodeURIComponent(rowId)}&download=1`} className={btn2}>
                Share my horsepower
              </a>
            )}
          </div>
        </div>
      ) : result?.status === "pending" ? (
        <p className="m-0 text-lg">
          <span className="mr-2 bg-[#3b1f8e] px-2 py-0.5 text-sm font-bold uppercase text-[#f8f3fe]">Being checked</span>
          {result.distance} in <strong>{result.time}</strong>. We will email you when it is approved.
        </p>
      ) : result?.status === "rejected" ? (
        <p className="m-0 text-lg">
          <span className="mr-2 bg-[#b42318] px-2 py-0.5 text-sm font-bold uppercase text-white">Needs another look</span>
          {result.reason ? `Reason: ${result.reason}. ` : ""}Please send it again below.
        </p>
      ) : win === "before" ? (
        <p className="m-0 text-lg">Run any day from 1 to 7 February 2027, then send your time and a screenshot here.</p>
      ) : win === "closed" ? (
        <p className="m-0 text-lg">The deadline to send results{virtualSubmitBy ? ` (${virtualSubmitBy})` : ""} has passed. Questions? WhatsApp {site.whatsappDisplay}.</p>
      ) : (
        <p className="m-0 text-lg">Ran your distance? Send your time and a screenshot from your running app or watch.</p>
      )}
      {canSend && <ResultForm rowId={rowId} again={Boolean(result)} defaults={result ? { ranOn: result.ranOn, time: result.time, link: result.link ?? "" } : undefined} />}
      <p className="m-0 text-sm text-ink/60">{virtualSubmitBy ? `Deadline: ${virtualSubmitBy}. ` : ""}You can also send it on WhatsApp to {site.whatsappDisplay}.</p>
    </div>
  );
}

import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ADMIN_COOKIE, isValidSession } from "@/lib/admin-auth";
import { listResults, type RunResult } from "@/lib/store";

export const metadata: Metadata = { title: "Virtual results", robots: { index: false, follow: false } };

const MESSAGES: Record<string, string> = {
  approved: "Approved. The runner has been emailed: their certificate is ready.",
  rejected: "Sent back. The runner has been emailed the reason and can send it again.",
  reason: "Please write a reason before sending a result back.",
  missing: "That result could not be found.",
  signin: "Please sign in again.",
};

/** The team's review list for Virtual Run results: newest waiting ones first, each with its screenshot. */
export default function ResultsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-24 pt-[clamp(128px,10vw,160px)]">
        <Suspense fallback={<p className="m-0">Loading…</p>}>{searchParams.then((q) => <Results msg={String(q.msg ?? "")} show={String(q.show ?? "pending")} />)}</Suspense>
      </section>
    </div>
  );
}

async function Results({ msg, show }: { msg: string; show: string }) {
  await connection();
  if (!isValidSession((await cookies()).get(ADMIN_COOKIE)?.value))
    return (
      <p className="m-0 text-lg">
        Please <Link href="/admin" className="underline">sign in on the admin page</Link> first.
      </p>
    );
  const all = await listResults();
  const count = (s: RunResult["status"]) => all.filter((r) => r.status === s).length;
  const shown = show === "all" ? all : all.filter((r) => r.status === show);
  const tab = (key: string, label: string) => (
    <Link
      href={`/admin/results?show=${key}`}
      className={`label inline-flex px-4 py-2 text-[0.8rem] no-underline ${show === key ? "bg-[#3b1f8e] text-[#f8f3fe]" : "border border-ink/40 text-ink"}`}
    >
      {label}
    </Link>
  );
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
        <div>
          <p className="label m-0 text-gold">Team only</p>
          <h1 className="display m-0 text-[clamp(36px,3.4vw,64px)] leading-none">Virtual results</h1>
        </div>
        <Link href="/admin" className="text-base underline underline-offset-4">
          Back to bookings
        </Link>
      </div>
      {MESSAGES[msg] && (
        <p role="status" className="m-0 bg-[#c6f432]/30 px-4 py-3 text-base">
          {MESSAGES[msg]}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {tab("pending", `Waiting (${count("pending")})`)}
        {tab("approved", `Approved (${count("approved")})`)}
        {tab("rejected", `Sent back (${count("rejected")})`)}
        {tab("all", `All (${all.length})`)}
      </div>
      {shown.length === 0 ? (
        <p className="m-0 text-lg text-ink/70">Nothing here.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-6 p-0">
          {shown.map((r) => (
            <li key={r.rowId} className="grid gap-5 border border-ink/25 p-5 md:grid-cols-[260px_1fr]">
              <a href={`/admin/results/file?row=${encodeURIComponent(r.rowId)}`} target="_blank" rel="noopener noreferrer" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element -- a private upload, served by the admin route */}
                <img src={`/admin/results/file?row=${encodeURIComponent(r.rowId)}`} alt={`Screenshot sent by ${r.runner}`} className="h-auto max-h-80 w-full border border-ink/20 object-contain" />
              </a>
              <div className="flex flex-col gap-3">
                <p className="m-0 text-xl font-bold">
                  {r.runner} · {r.distance} in {r.time}
                </p>
                <p className="m-0 text-base text-ink/70">
                  Ran on {r.ranOn} · Booking {r.ref} · {r.email} · sent {new Date(r.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </p>
                {r.link && (
                  <a href={r.link} target="_blank" rel="noopener noreferrer" className="w-fit underline underline-offset-4">
                    Open activity link
                  </a>
                )}
                <p className="m-0 text-base">
                  Status: <strong>{r.status === "pending" ? "Waiting" : r.status === "approved" ? "Approved" : `Sent back${r.reason ? ` (${r.reason})` : ""}`}</strong>
                </p>
                <div className="flex flex-wrap items-end gap-3">
                  {r.status !== "approved" && (
                    <form method="post" action="/api/admin/results">
                      <input type="hidden" name="row" value={r.rowId} />
                      <input type="hidden" name="action" value="approve" />
                      <button type="submit" className="label cursor-pointer border-0 bg-[#c6f432] px-5 py-3 text-[0.8rem] font-bold text-[#1e1146]">
                        Approve
                      </button>
                    </form>
                  )}
                  <form method="post" action="/api/admin/results" className="flex flex-wrap items-end gap-2">
                    <input type="hidden" name="row" value={r.rowId} />
                    <input type="hidden" name="action" value="reject" />
                    <label className="text-sm text-ink/70">
                      Reason
                      <input name="reason" required maxLength={200} placeholder="e.g. screenshot does not show the distance" className="mt-1 block w-72 border border-ink/30 bg-transparent px-3 py-2 text-base text-ink" />
                    </label>
                    <button type="submit" className="label cursor-pointer border border-[#b42318] bg-transparent px-5 py-3 text-[0.8rem] font-bold text-[#b42318]">
                      Send back
                    </button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

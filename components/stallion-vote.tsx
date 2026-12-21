"use client";

import { useState } from "react";

/** The name-the-stallion ballot, then the running totals. */
export function StallionVote({ names }: { names: string[] }) {
  const [counts, setCounts] = useState<Record<string, number> | null>(null);
  const [picked, setPicked] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function vote(name: string) {
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/vote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const d = await res.json().catch(() => ({}));
      if (d.counts) setCounts(d.counts);
      if (res.ok) setPicked(name);
      else setMsg(d.error ?? "Something went wrong. Please try again.");
    } catch {
      setMsg("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  return (
    <div className="flex flex-col gap-5">
      {counts ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {names.map((n) => {
            const pct = total ? Math.round(((counts[n] ?? 0) / total) * 100) : 0;
            return (
              <li key={n} className="flex flex-col gap-1">
                <div className="flex justify-between text-lg">
                  <span className="font-semibold">
                    {n}
                    {picked === n ? " ✓ your vote" : ""}
                  </span>
                  <span className="tabular-nums">{pct}%</span>
                </div>
                <div className="h-3 bg-ink/10">
                  <div className="h-3 bg-[#3b1f8e]" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {names.map((n) => (
            <button
              key={n}
              type="button"
              disabled={busy}
              onClick={() => vote(n)}
              className="display min-h-20 cursor-pointer border-2 border-[#3b1f8e] bg-transparent px-6 text-[1.8rem] text-ink transition-colors hover:bg-[#f2b705] disabled:opacity-60"
            >
              {n}
            </button>
          ))}
        </div>
      )}
      {(picked || msg) && (
        <p role="status" className="m-0 text-lg">
          {picked ? `Thank you! You voted for ${picked}.` : msg}
        </p>
      )}
    </div>
  );
}

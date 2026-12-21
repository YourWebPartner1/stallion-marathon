"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { prizes } from "@/lib/prizes";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** A Standard box for a Premium-only distance (33, 42 and 50 km). */
const amount = (n: number | null) => (n === null ? <span className="text-base font-normal text-[#1e1146]/50">Premium only</span> : rupees(n));
const GROUPS = [
  ["men", "Men"],
  ["women", "Women"],
] as const;
const line = "border-b border-[#3b1f8e]/20";

/** First-place prize money: one full table on laptops, Men and Women tabs on phones. */
export function PrizeTable() {
  const [tab, setTab] = useState<"men" | "women">("men");
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const next = tab === "men" ? "women" : "men";
    setTab(next);
    tabs.current[next]?.focus();
  };
  const cell = `${line} px-4 py-3.5 text-right text-[1.35rem] font-semibold tabular-nums`;
  return (
    <>
      {/* Laptops and tablets */}
      <table className="hidden w-full border-collapse bg-white text-[#1e1146] md:table">
        <caption className="sr-only">First-place prize money by distance, for men and women, Standard and Premium</caption>
        <thead className="text-[#f8f3fe]">
          <tr>
            <th rowSpan={2} scope="col" className="bg-[#1e1146] px-4 py-3 text-left text-lg font-bold">
              Distance
            </th>
            {GROUPS.map(([k, label]) => (
              <th key={k} colSpan={2} scope="colgroup" className={`px-4 pb-1 pt-3 text-center text-lg font-bold ${k === "men" ? "bg-[#3b1f8e]" : "bg-[#6439bd]"}`}>
                {label}
              </th>
            ))}
          </tr>
          <tr>
            {GROUPS.flatMap(([k]) =>
              ["Standard", "Premium"].map((t) => (
                <th key={k + t} scope="col" className={`px-4 pb-3 pt-1 text-right text-base font-semibold ${k === "men" ? "bg-[#3b1f8e]" : "bg-[#6439bd]"}`}>
                  {t}
                </th>
              )),
            )}
          </tr>
        </thead>
        <tbody>
          {prizes.map((p) => (
            <tr key={p.km} className="even:bg-[#f3ebfd]">
              <th scope="row" className={`${line} bg-[#f2b705] px-4 py-3.5 text-left text-[1.5rem] font-extrabold tabular-nums`}>
                {p.km}K
                {p.title && <span className="block text-sm font-semibold">{p.title}</span>}
              </th>
              <td className={cell}>{amount(p.men.standard)}</td>
              <td className={cell}>{rupees(p.men.premium)}</td>
              <td className={cell}>{amount(p.women.standard)}</td>
              <td className={cell}>{rupees(p.women.premium)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Phones */}
      <div className="md:hidden">
        <div role="tablist" aria-label="Prizes for" className="grid grid-cols-2" onKeyDown={onKey}>
          {GROUPS.map(([k, label]) => (
            <button
              key={k}
              ref={(el) => {
                tabs.current[k] = el;
              }}
              type="button"
              role="tab"
              id={`prize-tab-${k}`}
              aria-selected={tab === k}
              aria-controls={`prize-panel-${k}`}
              tabIndex={tab === k ? 0 : -1}
              onClick={() => setTab(k)}
              className={`min-h-12 cursor-pointer border-2 border-[#3b1f8e] text-lg font-bold ${tab === k ? "bg-[#3b1f8e] text-[#f8f3fe]" : "bg-white text-[#3b1f8e]"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {GROUPS.map(([k, label]) => (
          <div key={k} role="tabpanel" id={`prize-panel-${k}`} aria-labelledby={`prize-tab-${k}`} hidden={tab !== k}>
            <table className="w-full table-fixed border-collapse bg-white text-[#1e1146]">
              <caption className="sr-only">First-place prize money for {label.toLowerCase()}</caption>
              <thead>
                <tr className="bg-[#1e1146] text-[0.95rem] text-[#f8f3fe]">
                  <th scope="col" className="w-[28%] px-3 py-3 text-left">
                    Distance
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Standard
                  </th>
                  <th scope="col" className="px-3 py-3 text-right">
                    Premium
                  </th>
                </tr>
              </thead>
              <tbody>
                {prizes.map((p) => (
                  <tr key={p.km} className="even:bg-[#f3ebfd]">
                    <th scope="row" className={`${line} bg-[#f2b705] px-3 py-3 text-left text-xl font-extrabold tabular-nums`}>
                      {p.km}K
                      {p.title && <span className="block text-xs font-semibold">{p.title}</span>}
                    </th>
                    <td className={`${line} px-3 py-3 text-right text-lg font-semibold tabular-nums`}>{amount(p[k].standard)}</td>
                    <td className={`${line} px-3 py-3 text-right text-lg font-semibold tabular-nums`}>{rupees(p[k].premium)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </>
  );
}

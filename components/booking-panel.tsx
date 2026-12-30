import type { ReactNode } from "react";

/** Shared by the booking status page for runs and for workshops. */
export const btnPrimary =
  "label inline-flex items-center justify-center bg-[#f2b705] px-6 py-4 text-[0.8rem] font-bold text-[#1e1146] no-underline transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe] print:hidden";
export const btnSecondary =
  "label inline-flex items-center justify-center border border-ink/40 px-6 py-4 text-[0.8rem] text-ink no-underline transition-colors hover:bg-ink hover:text-navy print:hidden";

export function Panel({ tone, label, title, children }: { tone: "good" | "bad" | "neutral"; label: string; title: string; children: ReactNode }) {
  const mark = tone === "good" ? "✓" : tone === "bad" ? "!" : "…";
  const markClass = tone === "good" ? "bg-[#f2b705] text-[#1e1146]" : tone === "bad" ? "bg-[#b42318] text-white" : "bg-[#3b1f8e] text-[#f8f3fe]";
  return (
    <div role="status" className="flex flex-col gap-6 border-t border-ink/25 pt-8">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className={`grid size-12 shrink-0 place-items-center rounded-full text-2xl font-bold ${markClass}`}>
          {mark}
        </span>
        <p className="label m-0 text-gold">{label}</p>
      </div>
      <h1 className="display m-0 text-[clamp(34px,3.4vw,64px)] leading-[1.05]">{title}</h1>
      {children}
    </div>
  );
}

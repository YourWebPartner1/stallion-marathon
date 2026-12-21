"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const EXAMPLE = "Name, Class, Date of birth, T-shirt, Parent phone\nAarav Sharma, 6B, 2015-04-12, Kids M, 9876543210";

/** The coordinator's class list: paste rows or upload a CSV file. */
export function ClassListForm({ code, k }: { code: string; k: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("file");
    let csv = String(f.get("csv") ?? "");
    if (file instanceof File && file.size > 0) {
      if (file.size > 300_000) return setMsg({ ok: false, text: "That file is too large. Please send up to 500 students at a time." });
      csv = await file.text();
    }
    if (!csv.trim()) return setMsg({ ok: false, text: "Please paste the list or choose a CSV file." });
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/schools/list", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, k, csv }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setMsg({ ok: false, text: d.error ?? "Something went wrong. Please try again." });
      else {
        setMsg({ ok: true, text: `Thank you. We received ${d.rows} students and will be in touch with the invoice.` });
        e.currentTarget?.reset();
        router.refresh();
      }
    } catch {
      setMsg({ ok: false, text: "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-base font-semibold">
        Paste the list
        <textarea name="csv" rows={8} placeholder={EXAMPLE} className="border border-ink/40 bg-transparent px-4 py-3 font-mono text-sm font-normal text-ink" />
      </label>
      <label className="flex flex-col gap-2 text-base font-semibold">
        Or upload a CSV file
        <input type="file" name="file" accept=".csv,text/csv,text/plain" className="cursor-pointer border border-ink/40 px-4 py-3 text-base font-normal" />
      </label>
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`m-0 text-base ${msg.ok ? "font-semibold" : "text-[#8a1c1c]"}`}>
          {msg.text}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="cta min-h-14 w-fit cursor-pointer border-0 bg-[#f2b705] px-8 text-[1.05rem] text-[#1e1146] transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe] disabled:opacity-60"
      >
        {busy ? "Sending…" : "Send the class list"}
      </button>
    </form>
  );
}

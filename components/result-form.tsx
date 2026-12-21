"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const input =
  "mt-2 block w-full rounded-none border border-ink/40 bg-transparent px-4 py-3 text-base text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-gold";

/** Shrinks a photo to at most 1600 px and saves it as JPEG, so uploads stay small on phones. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob ?? file;
  } catch {
    return file;
  }
}

/** Send (or change) a Virtual Run result: date, time, optional app link and a screenshot. */
export function ResultForm({ rowId, again, defaults }: { rowId: string; again: boolean; defaults?: { ranOn: string; time: string; link: string } }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(!again);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const h = Number(f.get("h") || 0);
    const m = Number(f.get("m") || 0);
    const s = Number(f.get("s") || 0);
    const body = new FormData();
    body.set("row", rowId);
    body.set("ranOn", String(f.get("ranOn") ?? ""));
    body.set("time", `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    body.set("link", String(f.get("link") ?? ""));
    const shot = f.get("shot");
    if (shot instanceof File && shot.size > 0) body.set("shot", await shrink(shot), "run.jpg");
    setBusy(true);
    try {
      const res = await fetch("/api/my-run/result", { method: "POST", body });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.error ?? "Something went wrong. Please try again.");
      else router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="w-fit cursor-pointer border-0 bg-transparent p-0 text-base underline underline-offset-4">
        Change my result
      </button>
    );

  const [dh, dm, ds] = (defaults?.time ?? "").split(":");
  return (
    <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      <label className="text-base font-semibold">
        Date you ran
        <input type="date" name="ranOn" required min="2027-02-01" max="2027-02-07" defaultValue={defaults?.ranOn} className={input} />
      </label>
      <fieldset className="m-0 border-0 p-0">
        <legend className="p-0 text-base font-semibold">Your time</legend>
        <div className="mt-2 flex items-center gap-2">
          <input aria-label="Hours" type="number" name="h" min={0} max={23} required placeholder="h" defaultValue={dh} className={`${input} mt-0 w-20`} />
          <span aria-hidden>:</span>
          <input aria-label="Minutes" type="number" name="m" min={0} max={59} required placeholder="min" defaultValue={dm} className={`${input} mt-0 w-20`} />
          <span aria-hidden>:</span>
          <input aria-label="Seconds" type="number" name="s" min={0} max={59} required placeholder="sec" defaultValue={ds} className={`${input} mt-0 w-20`} />
        </div>
      </fieldset>
      <label className="text-base font-semibold sm:col-span-2">
        Screenshot from your running app or watch {again && <span className="font-normal text-ink/60">(leave empty to keep the one you sent)</span>}
        <input type="file" name="shot" accept="image/jpeg,image/png,image/webp" required={!again} className={`${input} cursor-pointer`} />
      </label>
      <label className="text-base font-semibold sm:col-span-2">
        Link to the activity <span className="font-normal text-ink/60">(optional, e.g. Strava)</span>
        <input type="url" name="link" placeholder="https://" defaultValue={defaults?.link} className={input} />
      </label>
      {error && (
        <p role="alert" className="m-0 text-base text-[#8a1c1c] sm:col-span-2">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="cta min-h-14 w-fit cursor-pointer border-0 bg-[#f2b705] px-8 text-[1.05rem] text-[#1e1146] transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe] disabled:opacity-60 sm:col-span-2"
      >
        {busy ? "Sending…" : again ? "Send my result again" : "Send my result"}
      </button>
    </form>
  );
}

"use client";

import { useState, type FormEvent } from "react";

/** My Run sign-in: email or phone in, a sign-in link out (by email). */
export function MyRunLogin() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/my-run/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ who: new FormData(e.currentTarget).get("who") }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.error ?? "Something went wrong. Please try again.");
      else setSent(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (sent)
    return (
      <div role="status" className="flex flex-col gap-2 border-2 border-[#3b1f8e] bg-[#f2b705]/25 p-5">
        <p className="m-0 text-lg font-bold">Check your email.</p>
        <p className="m-0 text-base text-ink/80">
          If we found a booking, a sign-in link is on its way to the email you booked with. It works for 30 minutes. Not there? Check spam, or try again.
        </p>
      </div>
    );
  return (
    <form onSubmit={onSubmit} className="flex max-w-xl flex-col gap-3">
      <label htmlFor="who" className="text-base font-semibold">
        Email or phone number you booked with
      </label>
      <input
        id="who"
        name="who"
        required
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com or 98765 43210"
        className="block w-full rounded-none border border-ink/40 bg-transparent px-4 py-4 text-lg text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-gold"
      />
      {error && (
        <p role="alert" className="m-0 text-base text-[#8a1c1c]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="cta min-h-14 w-fit cursor-pointer border-0 bg-[#f2b705] px-8 text-[1.1rem] text-[#1e1146] transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe] disabled:opacity-60"
      >
        {busy ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}

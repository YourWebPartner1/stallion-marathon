"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { isMinor } from "@/lib/age";
import { ADULT_SIZES, GENDERS, KID_SIZES } from "@/lib/group";
import type { RunnerExtras } from "@/lib/package-logic";
import { packages } from "@/lib/packages";
import { TrackerFields } from "@/components/tracker-fields";

const input =
  "mt-2 block w-full rounded-none border border-ink/30 bg-transparent px-4 py-3 text-base leading-[1.3] text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-gold";

function Field({ id, label, wide, optional, children }: { id: string; label: string; wide?: boolean; optional?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="text-sm text-ink/70">
        {label}
        {optional && " (optional)"}
      </label>
      {children}
    </div>
  );
}

/**
 * The "complete your details" form after a quick booking (Maya, 6 December
 * 2026). Only the fields this runner's package needs: date of birth, gender,
 * city, T-shirt, delivery address, the package's own extras (race distance,
 * shorts, pick-up, health check, workshops) and an emergency contact.
 */
export function CheckinForm({ order, token, pkgId, runner, addOn, workshops, tshirt, bookingHref }: { order: string; token: string; pkgId: string; runner: string; addOn: number; workshops?: string[]; tshirt: string; bookingHref: string }) {
  const pkg = packages.find((p) => p.id === pkgId)!;
  const [extras, setExtras] = useState<RunnerExtras>({ addOn, workshops });
  const [seats, setSeats] = useState<Record<string, number> | null>(null);
  const [dob, setDob] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    fetch("/api/workshops/seats")
      .then((r) => r.json())
      .then((d: { seats?: Record<string, number> | null }) => setSeats(d.seats ?? null))
      .catch(() => {});
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order,
          t: token,
          dob: get("dob"),
          gender: get("gender"),
          city: get("city"),
          guardian: get("guardian"),
          tshirt: get("tshirt"),
          address: get("address"),
          pin: get("pin"),
          emergency: get("emergency"),
          emergencyPhone: get("emergencyPhone"),
          organisation: get("organisation"),
          gstin: get("gstin"),
          notes: get("notes"),
          parentConsent: get("parentConsent"),
          ...extras,
        }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !out.ok) throw new Error(out.error ?? "Could not save your details. Please try again.");
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your details. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div role="status" className="flex flex-col gap-5 border-t-4 border-[#f2b705] bg-[#3b1f8e] p-[clamp(24px,3vw,48px)] text-[#f8f3fe]">
        <p className="display m-0 text-[clamp(32px,3vw,52px)] leading-[1.05]">Thank you, you&rsquo;re all set.</p>
        <p className="m-0 max-w-xl text-lg leading-[1.45] text-[#f8f3fe]/85">
          We have your details. We&rsquo;ll share BIB collection, start times and route details before race day.
        </p>
        <Link href={bookingHref} className="cta flex min-h-12 w-fit items-center bg-[#f2b705] px-6 py-3 text-[1.05rem] text-[#1e1146]">
          See your booking
        </Link>
      </div>
    );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
        {pkg.kid && (
          <Field id="guardian" label="Parent or guardian's full name" wide>
            <input id="guardian" name="guardian" required maxLength={120} autoComplete="name" className={input} />
          </Field>
        )}
        <Field id="dob" label={pkg.kid ? `${runner}'s date of birth` : "Date of birth"}>
          <input id="dob" name="dob" type="date" required min="1920-01-01" max={today} onChange={(e) => setDob(e.target.value)} className={input} />
        </Field>
        <Field id="gender" label="Gender">
          <select id="gender" name="gender" required defaultValue="" className={input}>
            <option value="" disabled>
              Choose one
            </option>
            {GENDERS.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </Field>
        <Field id="city" label="City">
          <input id="city" name="city" required maxLength={80} autoComplete="address-level2" className={input} />
        </Field>
        {pkg.tshirt && (
          <Field id="tshirt" label="T-shirt size">
            {/* Filled in with the size chosen when booking, if any. */}
            <select id="tshirt" name="tshirt" required defaultValue={(pkg.kid ? KID_SIZES : ADULT_SIZES).includes(tshirt) ? tshirt : ""} className={input}>
              <option value="" disabled>
                Choose a size
              </option>
              {(pkg.kid ? KID_SIZES : ADULT_SIZES).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
        )}
        {pkg.address && (
          <>
            <Field id="address" label={pkg.chapter === "virtual" ? "Delivery address for your medal and goodie bag" : "Delivery address for your BIB"} wide>
              <textarea id="address" name="address" required rows={2} maxLength={400} autoComplete="street-address" className={input} />
            </Field>
            <Field id="pin" label="PIN code">
              <input id="pin" name="pin" required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} title="Your 6-digit PIN code, such as 500032" autoComplete="postal-code" className={input} />
            </Field>
          </>
        )}
        <TrackerFields pkg={pkg} value={extras} onChange={(patch) => setExtras((m) => ({ ...m, ...patch }))} seats={seats} inputClass={input} lockAddOn kept={workshops} />
        <Field id="emergency" label="Emergency contact name">
          <input id="emergency" name="emergency" required maxLength={120} className={input} />
        </Field>
        <Field id="emergencyPhone" label="Emergency contact phone">
          <input id="emergencyPhone" name="emergencyPhone" type="tel" inputMode="tel" required pattern="[0-9+ \(\)\-]{8,18}" title="A phone number, digits only" className={input} />
        </Field>
        <Field id="organisation" label="School, college or running group" optional wide>
          <input id="organisation" name="organisation" maxLength={120} autoComplete="organization" className={input} />
        </Field>
        <Field id="gstin" label="Company name and GSTIN, for a tax invoice" optional wide>
          <input id="gstin" name="gstin" maxLength={120} className={input} />
        </Field>
        <Field id="notes" label="Anything else" optional wide>
          <textarea id="notes" name="notes" rows={2} maxLength={300} className={input} />
        </Field>
      </div>
      {isMinor(dob) && (
        <label className="flex items-start gap-3 text-base leading-[1.4]">
          <input type="checkbox" name="parentConsent" required className="mt-1 size-5 shrink-0 accent-[#3b1f8e]" />
          <span>The runner is under 18, and their parent or guardian has given permission to take part.</span>
        </label>
      )}
      {error && (
        <p role="alert" className="m-0 border-l-4 border-[#c0392b] bg-[#c0392b]/10 px-4 py-3 text-base">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="cta w-full cursor-pointer border-0 bg-[#f2b705] px-6 py-5 text-[1.15rem] text-[#1e1146] transition-colors duration-300 hover:bg-[#3b1f8e] hover:text-[#f8f3fe] disabled:cursor-wait disabled:opacity-70 sm:w-fit sm:px-12"
      >
        {busy ? "Saving…" : "Save my details"}
      </button>
    </form>
  );
}

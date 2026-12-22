"use client";

import { ADULT_SIZES } from "@/lib/group";
import { ADD_ON_PRICE, attendOptions, extraCount, maxExtras, needs, pickableWorkshops, picksRequired, raceDistances, type RunnerExtras } from "@/lib/package-logic";
import type { Pkg } from "@/lib/packages";

/**
 * Extra workshops at ₹200 + GST each (Maya, 21 December 2026): a small counter
 * on the booking form. Which workshops is chosen later, at web check-in.
 */
export function ExtraWorkshops({ pkg, value, onChange, prefix = "" }: { pkg: Pkg; value: unknown; onChange: (n: number) => void; prefix?: string }) {
  const n = needs(pkg);
  const max = maxExtras(pkg);
  if (!n.addOn || max < 1) return null;
  const count = extraCount(pkg, value);
  const free = n.picks === "all" ? 0 : n.picks;
  const btn =
    "flex size-11 cursor-pointer items-center justify-center border-2 border-[#3b1f8e] bg-white text-xl font-bold text-[#3b1f8e] disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-[#3b1f8e]/25 px-4 py-3 sm:col-span-2">
      <p className="m-0 text-base leading-[1.4]">
        {prefix}Extra workshops: ₹{ADD_ON_PRICE} + GST each
        <span className="block text-sm text-ink/60">
          {free ? `${free === 1 ? "One workshop is" : `${free} workshops are`} free with your package.` : "Basic has no free workshop."} You choose which at web check-in.
        </span>
      </p>
      <div className="flex items-center gap-2" role="group" aria-label={`${prefix}Extra workshops`}>
        <button type="button" className={btn} disabled={count <= 0} onClick={() => onChange(count - 1)} aria-label="One fewer extra workshop">
          −
        </button>
        <output aria-live="polite" className="min-w-8 text-center text-xl font-bold tabular-nums">
          {count}
        </output>
        <button type="button" className={btn} disabled={count >= max} onClick={() => onChange(count + 1)} aria-label="One more extra workshop">
          +
        </button>
      </div>
    </div>
  );
}

/**
 * The booking fields from Maya's tracker that depend on the package: shorts
 * (Mustang), pick-up and drop and the health-check slot (Clydesdale, Mustang,
 * VIP), the workshop add-on (Basic) and the workshop picker. Used for runner 1
 * and for each extra runner.
 */
export function TrackerFields({
  pkg,
  value,
  onChange,
  seats,
  prefix = "",
  idPrefix = "",
  inputClass,
  lockAddOn = false,
}: {
  pkg: Pkg;
  value: RunnerExtras;
  onChange: (patch: Partial<RunnerExtras>) => void;
  seats: Record<string, number> | null;
  /** Shown before each label, e.g. "Runner 2: ". */
  prefix?: string;
  idPrefix?: string;
  inputClass: string;
  /** The add-on was already decided and paid (the details page after a quick booking): hide its tick box. */
  lockAddOn?: boolean;
}) {
  const n = needs(pkg);
  const picks = picksRequired(pkg, value.addOn);
  const chosen = value.workshops ?? [];
  const label = "text-sm text-ink/70";

  return (
    <>
      {n.distance && (
        <div>
          <label htmlFor={`${idPrefix}distance`} className={label}>
            {prefix}Race distance
          </label>
          <select id={`${idPrefix}distance`} required value={value.distance ?? ""} onChange={(e) => onChange({ distance: e.target.value })} className={inputClass}>
            <option value="" disabled>
              Choose a distance
            </option>
            {raceDistances.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
      )}
      {n.shorts && (
        <div>
          <label htmlFor={`${idPrefix}shorts`} className={label}>
            {prefix}Shorts size
          </label>
          <select id={`${idPrefix}shorts`} required value={value.shorts ?? ""} onChange={(e) => onChange({ shorts: e.target.value })} className={inputClass}>
            <option value="" disabled>
              Choose a size
            </option>
            {ADULT_SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      )}
      {n.pickup && (
        <div className="sm:col-span-2">
          <label htmlFor={`${idPrefix}pickup`} className={label}>
            {prefix}Pick-up and drop location on race day
          </label>
          <textarea
            id={`${idPrefix}pickup`}
            required
            minLength={5}
            rows={2}
            maxLength={300}
            value={value.pickup ?? ""}
            onChange={(e) => onChange({ pickup: e.target.value })}
            placeholder="Address or landmark for pick-up"
            className={inputClass}
          />
        </div>
      )}
      {n.health && (
        <div className="sm:col-span-2">
          <label htmlFor={`${idPrefix}health`} className={label}>
            {prefix}Health check: preferred slot, or home-visit address
          </label>
          <textarea
            id={`${idPrefix}health`}
            required
            minLength={5}
            rows={2}
            maxLength={300}
            value={value.health ?? ""}
            onChange={(e) => onChange({ health: e.target.value })}
            placeholder="For example: Saturday mornings, or a home visit at …"
            className={inputClass}
          />
        </div>
      )}
      {!lockAddOn && (
        <ExtraWorkshops
          pkg={pkg}
          value={value.addOn}
          prefix={prefix}
          onChange={(count) => onChange({ addOn: count, workshops: chosen.slice(0, picksRequired(pkg, count)) })}
        />
      )}
      {n.attend && (
        <fieldset className="m-0 border-0 p-0 sm:col-span-2">
          <legend className={`${label} mb-2 p-0`}>{prefix}How will you join your workshop?</legend>
          <div className="flex flex-wrap gap-3">
            {attendOptions.map((o) => (
              <label key={o} className="flex min-h-11 cursor-pointer items-center gap-2 border border-[#3b1f8e]/40 px-4 text-base has-[:checked]:border-[#3b1f8e] has-[:checked]:bg-[#3b1f8e] has-[:checked]:text-[#f8f3fe]">
                <input
                  type="radio"
                  name={`${idPrefix}attend`}
                  value={o}
                  required
                  checked={value.attend === o}
                  onChange={() => onChange({ attend: o })}
                  className="size-4 accent-[#f2b705]"
                />
                {o}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {n.picks === "all" && <p className="m-0 text-sm text-ink/70 sm:col-span-2">{prefix}Includes every workshop, so there is nothing to choose.</p>}
      {picks > 0 && (
        <fieldset className="m-0 border-0 p-0 sm:col-span-2">
          <legend className={`${label} mb-2 p-0`}>
            {prefix}Choose {picks === 1 ? "your workshop" : `${picks} workshops`} ({chosen.length} of {picks} chosen)
          </legend>
          <p className="m-0 mb-2 text-sm text-ink/60">{pkg.chapter === "virtual" ? "Complimentary with your Virtual Run. " : ""}Workshop dates are coming soon; we will tell you before each one.</p>
          <div className="grid gap-px bg-ink/15 p-px sm:grid-cols-2">
            {pickableWorkshops.map((w) => {
              const on = chosen.includes(w);
              const left = seats?.[w];
              const full = left !== undefined && left <= 0;
              const disabled = !on && (full || chosen.length >= picks);
              return (
                <label key={w} className={`flex cursor-pointer items-start justify-between gap-3 p-3 text-sm ${on ? "bg-[#f2b705] text-[#1e1146]" : "bg-navy"} ${disabled ? "cursor-not-allowed opacity-50" : ""}`}>
                  <span className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={disabled}
                      onChange={(e) => onChange({ workshops: e.target.checked ? [...chosen, w] : chosen.filter((x) => x !== w) })}
                      className="mt-0.5 size-4 shrink-0 accent-[#3b1f8e]"
                    />
                    {w}
                  </span>
                  <span className="shrink-0 text-xs opacity-70">{full ? "Full" : left !== undefined && left <= 10 ? `${left} left` : ""}</span>
                </label>
              );
            })}
          </div>
          {/* Lets the form refuse to send until enough workshops are chosen, and name the field in the message. */}
          <label htmlFor={`${idPrefix}workshop-check`} className="sr-only">
            {prefix}Workshop choice
          </label>
          <input
            id={`${idPrefix}workshop-check`}
            tabIndex={-1}
            required
            // Not readOnly: browsers skip checking read-only fields. Typing is ignored; the value follows the picks.
            value={chosen.length === picks ? "ok" : ""}
            onChange={() => {}}
            className="pointer-events-none absolute h-px w-px opacity-0"
          />
        </fieldset>
      )}
    </>
  );
}

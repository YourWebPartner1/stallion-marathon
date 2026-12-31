"use client";

import { useId, useMemo, useState } from "react";
import { FormBand } from "@/components/form-band";
import { RegisterForm } from "@/components/register-form";
import { volunteerAreas, volunteerRoleCount, type VolunteerRole } from "@/lib/volunteer-roles";

const MOST = 5;
const all = volunteerAreas.flatMap((a) => a.roles);
const plain = (s: string) => s.toLowerCase().replace(/[’']/g, "");

/**
 * Volunteer roles to press, then the form (Maya, 31 December 2026: options to click for the
 * different roles, from her list of 200). The areas open one at a time, so the page stays short.
 */
export function VolunteerSignup() {
  const [open, setOpen] = useState<string | null>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [find, setFind] = useState("");
  const uid = useId();

  const words = plain(find).split(/\s+/).filter(Boolean);
  const found = useMemo(
    () => (words.length ? all.filter((r) => words.every((w) => plain(`${r.name} ${r.does}`).includes(w))) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the words come from `find`
    [find],
  );
  const chosen = picked.map((n) => all[n - 1]);
  const full = picked.length >= MOST;
  const toggle = (n: number) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : p.length < MOST ? [...p, n] : p));

  const list = (roles: VolunteerRole[]) => (
    <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
      {roles.map((r) => {
        const on = picked.includes(r.n);
        return (
          <li key={r.n} className="flex">
            <button
              type="button"
              aria-pressed={on}
              disabled={full && !on}
              onClick={() => toggle(r.n)}
              className={`flex w-full cursor-pointer items-start gap-3 border-2 px-4 py-3.5 text-left text-[#1e1146] transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#f2b705] disabled:cursor-not-allowed disabled:opacity-55 ${on ? "border-[#3b1f8e] bg-[#e9defb]" : "border-[#3b1f8e]/30 bg-white enabled:hover:border-[#3b1f8e]"}`}
            >
              <span aria-hidden className={`mt-0.5 grid size-6 shrink-0 place-items-center border-2 border-[#3b1f8e] ${on ? "bg-[#3b1f8e] text-[#f8f3fe]" : "bg-white text-transparent"}`}>
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3.5 10.5 8 15 16.5 5.5" />
                </svg>
              </span>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-lg font-bold leading-tight">{r.name}</span>
                <span className="text-base leading-[1.35] text-[#1e1146]/80">{r.does}</span>
                {r.q && <span className="mt-1 w-fit bg-[#f2b705] px-2 py-1 text-sm font-bold leading-none">Qualified people only</span>}
                {r.planned && <span className="mt-1 w-fit border border-[#3b1f8e]/50 px-2 py-1 text-sm font-semibold leading-none">Planned, to be confirmed</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <section id="roles" aria-labelledby="roles-title" className="scroll-mt-28 px-[max(20px,2.78vw)] pb-14 pt-4">
        <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-2">
            <h2 id="roles-title" className="display m-0 text-[clamp(34px,3.4vw,62px)] leading-[1.05] tracking-[-0.02em]">
              Choose your role
            </h2>
            <p className="m-0 text-lg leading-[1.4]">{`${volunteerRoleCount} roles. Open an area and tap the roles you like, up to ${MOST}.`}</p>
          </div>
          <div className="w-full lg:w-[420px]">
            <label htmlFor={`${uid}-find`} className="text-base font-semibold">
              Find a role
            </label>
            <input
              id={`${uid}-find`}
              type="search"
              value={find}
              onChange={(e) => setFind(e.target.value)}
              placeholder="For example: water, photo, school"
              className="mt-2 block w-full rounded-none border-2 border-[#3b1f8e]/50 bg-white px-4 py-3 text-base text-[#1e1146] placeholder:text-[#1e1146]/60 focus:border-[#3b1f8e] focus:outline-2 focus:outline-offset-2 focus:outline-gold"
            />
          </div>
        </div>

        {words.length > 0 ? (
          <div className="flex flex-col gap-4">
            <p className="m-0 text-lg font-semibold" aria-live="polite">
              {found.length === 0 ? "No role found. Try another word." : `${found.length} ${found.length === 1 ? "role" : "roles"} found`}
            </p>
            {list(found)}
          </div>
        ) : (
          <div className="border-t border-[#3b1f8e]/30">
            {volunteerAreas.map((a) => {
              const isOpen = open === a.id;
              const mine = a.roles.filter((r) => picked.includes(r.n)).length;
              return (
                <div key={a.id} className="border-b border-[#3b1f8e]/30">
                  <h3 className="m-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`${uid}-${a.id}`}
                      onClick={() => setOpen(isOpen ? null : a.id)}
                      className={`flex min-h-16 w-full cursor-pointer items-center gap-4 border-0 px-4 py-3 text-left transition-colors focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#f2b705] ${isOpen ? "bg-[#3b1f8e] text-[#f8f3fe]" : "bg-transparent text-ink hover:bg-[#e9defb]"}`}
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-xl font-bold leading-tight">{a.title}</span>
                        <span className="text-base font-normal leading-tight opacity-85">
                          {a.when && `${a.when} · `}
                          {a.roles.length} roles
                          {mine > 0 && ` · ${mine} chosen`}
                        </span>
                      </span>
                      <svg aria-hidden viewBox="0 0 24 24" className={`size-6 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 9l7 7 7-7" />
                      </svg>
                    </button>
                  </h3>
                  <div id={`${uid}-${a.id}`} hidden={!isOpen} className="py-4">
                    {isOpen && list(a.roles)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Hidden, not taken out, while nothing is chosen: the form below does not jump. */}
      <div className={`sticky bottom-0 z-30 bg-[#3b1f8e] py-3 pl-[max(20px,2.78vw)] pr-[72px] text-[#f8f3fe] md:pr-[max(20px,2.78vw)]${picked.length ? "" : " invisible"}`}>
        <div className="flex items-center justify-between gap-4">
          <p className="m-0 text-base font-semibold leading-tight" aria-live="polite">
            {full ? `${MOST} of ${MOST} roles chosen` : `${picked.length} ${picked.length === 1 ? "role" : "roles"} chosen`}
          </p>
          <a href="#join" className="cta flex min-h-12 shrink-0 items-center bg-[#c8f52e] px-5 text-base text-[#1e1146] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#f2b705]">
            Next
          </a>
        </div>
      </div>

      <section id="join" aria-labelledby="join-title" className="scroll-mt-28 px-[max(20px,2.78vw)] pb-14 pt-6">
        <FormBand
          id="join-title"
          eyebrow="Become a Volunteer"
          title="Help bring Chapter I to life."
          body="Send us your details, and we’ll confirm your role and reporting time."
        >
          <RegisterForm kind="volunteer" extra={[["Roles", chosen.length ? chosen.map((r) => `${r.name} (${r.n})`).join(", ") : "Any role"]]}>
            <p className="m-0 mb-2 text-lg font-bold">Your roles</p>
            {chosen.length ? (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {chosen.map((r) => (
                  <li key={r.n}>
                    <button
                      type="button"
                      onClick={() => toggle(r.n)}
                      aria-label={`Remove ${r.name}`}
                      className="flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-[#3b1f8e] px-3 py-2 text-left text-base font-semibold leading-tight text-[#f8f3fe] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#f2b705]"
                    >
                      {r.name}
                      <span aria-hidden className="text-xl leading-none">×</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              // As tall as a role button, so the form stays still when the last role is removed.
              <p className="m-0 flex min-h-11 items-center gap-1.5 text-base leading-[1.4]">
                Any role.
                <a href="#roles" className="font-semibold underline underline-offset-4">
                  Choose roles
                </a>
              </p>
            )}
          </RegisterForm>
        </FormBand>
      </section>
    </>
  );
}

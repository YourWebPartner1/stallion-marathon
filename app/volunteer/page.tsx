import type { Metadata } from "next";
import { Seo } from "@/components/seo";
import { VolunteerSignup } from "@/components/volunteer-signup";
import { volunteerBenefits, volunteerShifts } from "@/lib/content";
import { volunteerRoleCount } from "@/lib/volunteer-roles";

export const metadata: Metadata = {
  alternates: { canonical: "/volunteer" },
  title: { absolute: "Volunteer at Stallion Marathon" },
  description: `Our volunteers are the crew that keeps Stallion Marathon running. Choose from ${volunteerRoleCount} roles, see the benefits, and sign up.`,
};

/**
 * Volunteers (Maya's change brief, 30 November 2026; called "Volunteers" everywhere since
 * 5 December 2026, not "Stable Squad"). Since 31 December 2026 the roles come first and can be
 * pressed: her list of 200, then the form, then the benefits.
 */
export default function VolunteerPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <Seo trail={[["Volunteer", "/volunteer"]]} />
      <section className="flex flex-col gap-3 px-[max(20px,2.78vw)] pb-6 pt-[116px] sm:pt-[132px]">
        <h1 className="display m-0 text-[clamp(44px,4.6vw,80px)] leading-none tracking-[-0.02em]">Volunteers</h1>
        <p className="m-0 text-[clamp(20px,1.6vw,26px)] leading-[1.3]">The crew that keeps the race running.</p>
      </section>

      <VolunteerSignup />

      <section id="benefits" aria-labelledby="benefits-title" className="scroll-mt-28 px-[max(20px,2.78vw)] pb-[max(80px,7vw)]">
        <h2 id="benefits-title" className="display m-0 mb-6 text-[clamp(34px,3.4vw,62px)] leading-[1.05] tracking-[-0.02em]">
          What you get
        </h2>
        <ul className="m-0 grid list-none gap-x-8 gap-y-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {volunteerBenefits.map((b) => (
            <li key={b} className="flex gap-3 text-lg leading-[1.35]">
              <svg aria-hidden viewBox="0 0 20 20" className="mt-[0.15em] size-[1.1em] shrink-0 text-[#3b1f8e]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3.5 10.5 8 15 16.5 5.5" />
              </svg>
              {b}
            </li>
          ))}
        </ul>
        <h2 className="m-0 mt-10 text-xl font-bold">Your time</h2>
        <p className="m-0 mt-2 max-w-3xl text-lg leading-[1.45]">{volunteerShifts}</p>
      </section>
    </div>
  );
}

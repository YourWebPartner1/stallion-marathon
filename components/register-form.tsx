"use client";

import { useState, type FormEvent } from "react";
import { site, volunteerRoles } from "@/lib/content";
import { publicWorkshops } from "@/lib/book-slots";
import { quoteOptions } from "@/lib/sponsorship";
import { sendForm, type FormResult } from "@/lib/send-form";

type Field = {
  name: string;
  label: string;
  type?: "text" | "tel" | "email" | "number" | "select" | "textarea" | "checkbox";
  options?: string[];
  optional?: boolean;
  autoComplete?: string;
  wide?: boolean;
};

const contact: Field[] = [
  { name: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
];

const forms = {
  volunteer: {
    heading: "Volunteer sign-up",
    submit: "Become a Volunteer",
    fields: [
      { name: "name", label: "Full name", autoComplete: "name", wide: true },
      ...contact,
      { name: "area", label: "Area or city" },
      { name: "role", label: "Preferred role", type: "select", options: [...volunteerRoles.map((r) => r.label), "Any role"] },
      { name: "when", label: "When can you help?", type: "select", options: ["Before race day", "On race day", "Both"] },
      { name: "note", label: "Anything you would like to help with", type: "textarea", optional: true, wide: true },
    ],
  },
  // Maya, December 2026: the public workshops, the adoption drive and sponsorship quotes.
  workshop: {
    heading: "Workshop seat request",
    submit: "Reserve my seat",
    fields: [
      { name: "name", label: "Full name", autoComplete: "name", wide: true },
      ...contact,
      { name: "session", label: "Session", type: "select", options: [...publicWorkshops.natureDays.flatMap((d) => publicWorkshops.slots.map((s) => `${d}, ${s.time}, ${s.title}`)), ...publicWorkshops.febTopics.flatMap((t) => publicWorkshops.febSlots.map((s) => `1–7 February, ${s.toLowerCase()}, ${t}`)), `1–7 February, ${publicWorkshops.paw}`], wide: true },
      { name: "day", label: "Which day, for a February workshop?", type: "select", options: publicWorkshops.febDays, optional: true, wide: true },
      { name: "extra", label: `Extra workshops, ${publicWorkshops.extraPrice} each`, type: "textarea", optional: true, wide: true },
      { name: "people", label: "How many people?", type: "number", wide: true },
    ],
  },
  adoption: {
    heading: "Adoption drive sign-up",
    submit: "I’m coming",
    fields: [
      { name: "name", label: "Full name", autoComplete: "name", wide: true },
      ...contact,
      { name: "note", label: "Which pet are you hoping to meet?", type: "textarea", optional: true, wide: true },
    ],
  },
  sponsor: {
    heading: "Sponsorship quote request",
    submit: "Request a quote",
    fields: [
      { name: "name", label: "Full name", autoComplete: "name" },
      { name: "company", label: "Company", autoComplete: "organization" },
      ...contact,
      { name: "option", label: "Sponsorship", type: "select", options: quoteOptions, wide: true },
      { name: "note", label: "Anything you would like to tell us", type: "textarea", optional: true, wide: true },
    ],
  },
} satisfies Record<string, { heading: string; submit: string; fields: Field[] }>;

const inputClass =
  "mt-2 block w-full rounded-none border border-ink/30 bg-transparent px-4 py-3 text-base leading-[1.3] text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-gold";

/**
 * Each form goes to its team inbox by email (change brief, 30 November 2026):
 * support@. Volunteers go to WhatsApp instead (Maya, 24 December 2026). If email can't be
 * sent, the visitor's WhatsApp opens with the same details instead.
 */
export function RegisterForm({ kind }: { kind: keyof typeof forms }) {
  const form: { heading: string; submit: string; fields: Field[] } = forms[kind];
  const [result, setResult] = useState<FormResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const el = e.currentTarget;
    const data = new FormData(el);
    const lines = form.fields.flatMap((f): [string, string][] => {
      const v = String(data.get(f.name) ?? "").trim();
      if (f.type === "checkbox") return v ? [[f.name === "agree" ? "Agreed to be contacted and to the terms" : f.label, "Yes"]] : [];
      return v ? [[f.label.replace(/\?$/, ""), v]] : [];
    });
    setBusy(true);
    const r = await sendForm(kind, form.heading, lines, String(data.get("website") ?? ""));
    setBusy(false);
    setResult(r);
    if (r.via === "email") el.reset();
  }

  return (
    <form onSubmit={onSubmit} aria-label={form.heading} className="relative grid gap-x-6 gap-y-6 sm:grid-cols-2">
      {/* Left empty by people; robots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" />
      {form.fields.map((f) => {
        const id = `${kind}-${f.name}`;
        const common = {
          id,
          name: f.name,
          required: !f.optional,
          autoComplete: f.autoComplete,
          className: inputClass,
        };
        return (
          f.type === "checkbox" ? (
            <label key={f.name} htmlFor={id} className="flex items-start gap-3 text-base leading-[1.4] sm:col-span-2">
              <input id={id} name={f.name} type="checkbox" required={!f.optional} className="mt-1 size-5 shrink-0 accent-[#3b1f8e]" />
              <span>{f.label}.</span>
            </label>
          ) : (
          <div key={f.name} className={f.wide ? "sm:col-span-2" : ""}>
            <label htmlFor={id} className="text-sm text-ink/70">
              {f.label}
              {f.optional && " (optional)"}
            </label>
            {f.type === "select" ? (
              <select {...common} defaultValue="">
                <option value="" disabled>
                  Choose one
                </option>
                {f.options?.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea {...common} rows={3} maxLength={500} />
            ) : (
              <input
                {...common}
                type={f.type ?? "text"}
                maxLength={120}
                {...(f.type === "number" ? { min: 1, inputMode: "numeric" as const } : {})}
                {...(f.type === "tel"
                  ? { inputMode: "tel" as const, pattern: "[0-9+ \\(\\)\\-]{8,18}", title: "A phone number, digits only" }
                  : {})}
              />
            )}
          </div>
          )
        );
      })}

      <div className="flex flex-col gap-4 sm:col-span-2">
        <button
          type="submit"
          disabled={busy}
          className="label w-full cursor-pointer border-0 bg-[#3b1f8e] px-6 py-5 text-[#f8f3fe] transition-colors duration-300 hover:bg-[#f2b705] hover:text-[#1e1146] disabled:cursor-wait disabled:opacity-70 sm:w-fit sm:px-10"
        >
          {busy ? "Sending…" : form.submit}
        </button>
        <p className="m-0 max-w-xl text-sm leading-[1.4] text-ink/70" aria-live="polite">
          {result?.via === "email" ? (
            <span className="text-base text-ink">Thank you, it&rsquo;s sent. Our team will reply within 2 working days from {result.inbox}.</span>
          ) : result?.via === "whatsapp" ? (
            <>
              Your message is ready in WhatsApp. Press send there to finish.{" "}
              <a href={result.link} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                Open WhatsApp again
              </a>
              , or call{" "}
              <a href={`tel:+91${site.phone}`} className="underline underline-offset-4">
                {site.phoneDisplay}
              </a>
              .
            </>
          ) : (
            kind === "volunteer" ? "This opens WhatsApp with your details filled in. Press send there to finish." : "Your details go straight to our team, and we reply within 2 working days."
          )}
        </p>
      </div>
    </form>
  );
}

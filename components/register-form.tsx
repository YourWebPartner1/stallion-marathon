"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { site } from "@/lib/content";
import { bookable, bookableTitles, dayAndTime, needsSlot, NOT_OPEN, publicWorkshops, seatPrice, sessionsFor, slotted, slotTimes } from "@/lib/book-slots";
import { loadCheckout, MODE, ONLINE } from "@/lib/checkout-client";
import { quoteOptions } from "@/lib/sponsorship";
import { track } from "@/lib/analytics";
import { sendForm, type FormResult } from "@/lib/send-form";

type Field = {
  name: string;
  label: string;
  type?: "text" | "tel" | "email" | "number" | "select" | "textarea" | "checkbox" | "choices";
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
      { name: "when", label: "When can you help?", type: "select", options: ["Before race day", "On race day", "After race day", "Any time"], wide: true },
      { name: "note", label: "Anything you would like to help with", type: "textarea", optional: true, wide: true },
    ],
  },
  // Maya, December 2026: the public workshops, the adoption drive and sponsorship quotes.
  workshop: {
    heading: "Workshop seat request",
    submit: "Reserve my seat",
    fields: [
      { name: "session", label: "Choose your workshops", type: "choices", options: publicWorkshops.list, wide: true },
      { name: "day", label: "Day", type: "select", options: publicWorkshops.febDays },
      { name: "time", label: "Time", type: "select", options: publicWorkshops.febSlots },
      { name: "slot", label: `Time for ${slotted.title}, ${slotted.day}`, type: "select", options: slotTimes, wide: true },
      { name: "people", label: "How many people?", type: "number", wide: true },
      { name: "name", label: "Full name", autoComplete: "name", wide: true },
      ...contact,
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

const SEAT_DRAFT = "sm-seat-draft";
const SEAT_BACK = "sm-seat-back";
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const headCount = (v: unknown) => Math.min(publicWorkshops.peopleMax, Math.max(1, Math.floor(Number(v)) || 1));

const inputClass =
  "mt-2 block w-full rounded-none border border-ink/30 bg-transparent px-4 py-3 text-base leading-[1.3] text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-gold";

/**
 * Each form goes to its team inbox by email (change brief, 30 November 2026):
 * support@. Volunteers go to WhatsApp instead (Maya, 24 December 2026). If email can't be
 * sent, the visitor's WhatsApp opens with the same details instead.
 */
export function RegisterForm({ kind, extra = [], children }: { kind: keyof typeof forms; /** Sent with the answers, after them. */ extra?: [string, string][]; /** Shown above the first field. */ children?: ReactNode }) {
  const form: { heading: string; submit: string; fields: Field[] } = forms[kind];
  const [result, setResult] = useState<FormResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  // Workshop seats are paid online once the payment keys are in; until then the form sends a request.
  const pays = kind === "workshop" && ONLINE;
  const [people, setPeople] = useState(1);
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  // This page has gone to the payment.
  const paying = useRef(false);
  const cost = seatPrice(picked.length, people);

  // Fills the form in again. Nothing the visitor typed meanwhile is replaced.
  const fill = useCallback((d: Record<string, string | string[]>) => {
    for (const [k, v] of Object.entries(d)) {
      const el = formRef.current?.elements.namedItem(k);
      if (typeof v === "string" && (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) && !el.value) el.value = v;
    }
    if (Array.isArray(d.session)) setPicked(d.session.filter((w) => bookableTitles().includes(w)));
    const count = formRef.current?.elements.namedItem("people");
    if (count instanceof HTMLInputElement) setPeople(headCount(count.value));
  }, []);

  // Back or reload: the workshops, days and details are still there. The browser's own way is not used for
  // the workshops: it can tick a box without the price knowing. Kept in this tab only.
  useEffect(() => {
    if (kind !== "workshop") return;
    const path = window.location.pathname;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const back = nav !== undefined && nav.type !== "navigate" && new URL(nav.name).pathname === path;
    const saved = (key: string) => {
      try {
        return JSON.parse(sessionStorage.getItem(key) ?? "null") as Record<string, string | string[]> | null;
      } catch {
        return null;
      }
    };
    // Otherwise, "Try again" after a payment that did not go through. Any other visit starts empty.
    const again = pays && new URLSearchParams(window.location.search).has("again");
    const d = (back && saved(SEAT_BACK)) || (again && saved(SEAT_DRAFT));
    try {
      sessionStorage.removeItem(SEAT_BACK);
    } catch {}
    const ticked = formRef.current ? new FormData(formRef.current).getAll("session").map(String) : [];
    // Boxes ticked before this code was ready count too.
    if (d) fill(ticked.length ? { ...d, session: ticked } : d);
    else if (ticked.length) fill({ session: ticked });
    const keep = () => {
      const f = formRef.current;
      if (!f) return;
      const value = (k: string) => (f.elements.namedItem(k) as HTMLInputElement | HTMLSelectElement | null)?.value ?? "";
      const session = new FormData(f).getAll("session");
      const rest = Object.fromEntries(["day", "time", "slot", "people", "name", "phone", "email"].map((k) => [k, value(k)]));
      if (!session.length && !Object.values(rest).some(Boolean)) return;
      try {
        sessionStorage.setItem(SEAT_BACK, JSON.stringify({ session, ...rest }));
      } catch {}
    };
    // Back to this same page, kept whole by the browser. Paid meanwhile (the booking page forgets the
    // saved details): start empty.
    const shown = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setBusy(false);
      if (paying.current && !saved(SEAT_DRAFT)) {
        formRef.current?.reset();
        setPicked([]);
        setPeople(1);
      }
      paying.current = false;
      try {
        sessionStorage.removeItem(SEAT_BACK);
      } catch {}
    };
    window.addEventListener("pagehide", keep);
    window.addEventListener("pageshow", shown);
    return () => {
      window.removeEventListener("pagehide", keep);
      window.removeEventListener("pageshow", shown);
    };
  }, [kind, pays, fill]);

  async function pay(data: FormData) {
    setBusy(true);
    setError("");
    const get = (k: string) => String(data.get(k) ?? "").trim();
    const details = { day: get("day"), time: get("time"), slot: get("slot"), people: get("people"), name: get("name"), phone: get("phone"), email: get("email") };
    try {
      sessionStorage.setItem(SEAT_DRAFT, JSON.stringify({ ...details, session: picked }));
      paying.current = true;
    } catch {}
    // Kept above until paid. The browser must not keep its own copy: after paying, Back would show it again.
    formRef.current?.querySelectorAll("input[type=text], input[type=tel], input[type=email]").forEach((el) => el.setAttribute("autocomplete", "off"));
    try {
      const res = await fetch("/api/payments/workshop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...details, workshops: picked, website: get("website") }) });
      const order = (await res.json().catch(() => ({}))) as { orderId?: string; sessionId?: string; mode?: string; error?: string };
      if (!res.ok || !order.orderId || !order.sessionId) throw new Error(order.error ?? "Could not start the payment. Please try again.");
      if (!(await loadCheckout()) || !window.Cashfree) throw new Error("The payment page could not load. Check your connection and try again.");
      track("begin_checkout", { value: cost.total, currency: "INR", run_type: "workshop", runners: people });
      // On the website: Cashfree's own page, which comes back to /booking. On a test machine (http) it opens over this page.
      const https = window.location.protocol === "https:";
      const out = await window.Cashfree({ mode: order.mode === "production" ? "production" : MODE }).checkout({ paymentSessionId: order.sessionId, redirectTarget: https ? "_self" : "_modal" });
      if (https) {
        if (out?.error) throw new Error("The payment page could not open. Please try again.");
        return;
      }
      const check = (await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.orderId }) }).then((r) => r.json()).catch(() => ({}))) as { ok?: boolean; attempted?: boolean };
      if (!check.ok && !check.attempted && out.error) throw new Error("Payment not completed. Please try again.");
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load, so the server asks Cashfree afresh
      window.location.assign(`/booking?order=${encodeURIComponent(order.orderId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the payment. Please try again.");
      setBusy(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const el = e.currentTarget;
    const data = new FormData(el);
    if (pays) return pay(data);
    const lines = form.fields.flatMap((f): [string, string][] => {
      // Each workshop is sent with its own day and time.
      if (kind === "workshop" && f.type === "choices") return sessionsFor(picked, String(data.get("day") ?? ""), String(data.get("time") ?? ""), String(data.get("slot") ?? "")).map((s) => [s.workshop, dayAndTime(s)]);
      if (kind === "workshop" && ["day", "time", "slot"].includes(f.name)) return [];
      const v = f.type === "choices" ? data.getAll(f.name).join(", ") : String(data.get(f.name) ?? "").trim();
      if (f.type === "checkbox") return v ? [[f.name === "agree" ? "Agreed to be contacted and to the terms" : f.label, "Yes"]] : [];
      return v ? [[f.label.replace(/\?$/, ""), v]] : [];
    });
    setBusy(true);
    setError("");
    const r = await sendForm(kind, form.heading, [...lines, ...extra], String(data.get("website") ?? ""));
    setBusy(false);
    // Refused: nothing was sent, and the details stay in the form.
    if (r.via === "refused") {
      setResult(null);
      return setError(r.error);
    }
    setResult(r);
    if (r.via === "email") {
      // Sent: nothing is kept for the next one.
      el.reset();
      setPicked([]);
      setPeople(1);
      if (kind === "workshop")
        try {
          sessionStorage.removeItem(SEAT_BACK);
          sessionStorage.removeItem(SEAT_DRAFT);
        } catch {}
    }
  }

  return (
    <form data-clarity-mask="true" ref={formRef} onSubmit={onSubmit} aria-label={form.heading} className="relative grid gap-x-6 gap-y-6 sm:grid-cols-2">
      {/* Left empty by people; robots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px opacity-0" />
      {children && <div className="sm:col-span-2">{children}</div>}
      {form.fields.map((f) => {
        const id = `${kind}-${f.name}`;
        // Kept in the page while not needed, so the browser knows the form again after Back.
        const off = kind === "workshop" && (f.name === "slot" ? !picked.includes(slotted.title) : (f.name === "day" || f.name === "time") && !needsSlot(picked));
        const common = {
          id,
          name: f.name,
          required: !f.optional && !off,
          disabled: off,
          autoComplete: f.autoComplete ?? (kind === "workshop" ? "off" : undefined),
          className: inputClass,
          // An empty title stops the browser's own "Please fill out this field" hint on hover, before
          // anything is sent. The check when the form is sent stays.
          ...(kind === "volunteer" ? { title: "" } : {}),
        };
        return (
          f.type === "choices" ? (
            <fieldset key={f.name} className="m-0 min-w-0 border-0 p-0 sm:col-span-2">
              <legend className="mb-2 p-0 text-lg font-bold">{f.label}</legend>
              <div className="flex flex-col gap-2">
                {f.options?.map((o) => {
                  const on = picked.includes(o), own = publicWorkshops.all.find((w) => w.title === o), closed = own !== undefined && !bookable(own);
                  return (
                    <label key={o} className={`flex min-h-13 items-center gap-3 border-2 px-4 py-2 text-lg leading-[1.2] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#f2b705] ${closed ? "cursor-not-allowed border-[#3b1f8e]/20" : `cursor-pointer ${on ? "border-[#3b1f8e] bg-[#3b1f8e]/[0.08] font-semibold" : "border-[#3b1f8e]/35 hover:border-[#3b1f8e]"}`}`}>
                      <input
                        type="checkbox"
                        autoComplete="off"
                        name={f.name}
                        value={o}
                        checked={on}
                        disabled={closed}
                        // At least one: the browser asks for it on the first until something is chosen.
                        required={picked.length === 0}
                        onChange={() => setPicked(on ? picked.filter((x) => x !== o) : [...picked, o])}
                        className="size-5 shrink-0 accent-[#3b1f8e]"
                      />
                      <span className="min-w-0">
                        {o}
                        <span className="block text-base font-normal text-[#1e1146]/75">{own?.day ? dayAndTime(own) : publicWorkshops.dates}{closed && `. ${NOT_OPEN}.`}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="m-0 mt-3 text-lg font-bold" aria-live="polite">
                {picked.length ? `₹${publicWorkshops.first + publicWorkshops.extra * (picked.length - 1)} + GST per person` : `${publicWorkshops.price} for one. ${publicWorkshops.extraPrice} for each extra one.`}
              </p>
            </fieldset>
          ) : f.type === "checkbox" ? (
            <label key={f.name} htmlFor={id} className="flex items-start gap-3 text-base leading-[1.4] sm:col-span-2">
              <input id={id} name={f.name} type="checkbox" required={!f.optional} className="mt-1 size-5 shrink-0 accent-[#3b1f8e]" />
              <span>{f.label}.</span>
            </label>
          ) : (
          <div key={f.name} hidden={off} className={f.wide ? "sm:col-span-2" : ""}>
            <label htmlFor={id} className="text-sm text-ink/70">
              {f.label}
              {kind === "workshop" && (f.name === "day" || f.name === "time") && " in February"}
              {f.optional && " (optional)"}
            </label>
            {f.type === "select" ? (
              // No default value: setting one here would clear what the browser put back after Back.
              <select {...common}>
                <option value="">Choose one</option>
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
                {...(f.type === "number" ? { min: 1, inputMode: "numeric" as const, ...(kind === "workshop" ? { max: publicWorkshops.peopleMax, onChange: (e: ChangeEvent<HTMLInputElement>) => setPeople(headCount(e.target.value)) } : {}) } : {})}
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
          {pays ? (busy ? "Opening secure payment…" : picked.length ? `Pay ${rupees(cost.total)} now` : "Pay now") : busy ? "Sending…" : form.submit}
        </button>
        {error && (
          <p role="alert" className="m-0 border-l-4 border-[#b42318] pl-3 text-base font-semibold leading-[1.4]">
            {error}
          </p>
        )}
        <p className="m-0 max-w-xl text-sm leading-[1.4] text-ink/70" aria-live="polite">
          {pays ? (
            <>
              {picked.length > 0 && (
                <span className="mb-2 block text-base text-ink">
                  {rupees(cost.price)} + GST {rupees(cost.gst)} for {people} {people === 1 ? "person" : "people"}.
                </span>
              )}
              Secure payment by Cashfree: UPI, cards and net banking. By paying you accept our{" "}
              <Link href="/terms" className="underline underline-offset-4">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/refund-policy" className="underline underline-offset-4">
                refund policy
              </Link>
              . We will send you the exact time and place.
            </>
          ) : result?.via === "email" ? (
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
            kind === "workshop" ? "Our team will contact you to confirm your seat and payment." : kind === "volunteer" ? "This opens WhatsApp with your details filled in. Press send there to finish." : "Your details go straight to our team, and we reply within 2 working days."
          )}
        </p>
      </div>
    </form>
  );
}

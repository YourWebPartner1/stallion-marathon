"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import Link from "next/link";
import { priceOf } from "@/lib/packages";

type Who = "new" | "some" | "regular" | "kid";
type Where = "hyd" | "india";
type Goal = "fun" | "medal" | "all";

const QUESTIONS = [
  {
    key: "who",
    title: "Who is running?",
    options: [
      ["new", "Someone new to running"],
      ["some", "Someone who runs now and then"],
      ["regular", "A regular runner"],
      ["kid", "A child under 12"],
    ],
  },
  {
    key: "where",
    title: "Where will you be in February and March?",
    options: [
      ["hyd", "In Hyderabad"],
      ["india", "Somewhere else in India"],
    ],
  },
  {
    key: "goal",
    title: "What do you want from it?",
    options: [
      ["fun", "A fun morning out"],
      ["medal", "A timed run and a finisher's medal"],
      ["all", "The full experience, with extras"],
    ],
  },
] as const;

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** The recommendation for a set of answers: a package id, why, and a booking link with that package chosen. */
function recommend(who: Who, where: Where, goal: Goal) {
  if (who === "kid") {
    return { id: "stud-1", title: "Stud: the kids' fun run", why: "A 1, 2 or 3 km fun run on Race Day, made for children under 12.", href: "/book/details?run=kids&distance=1#booking" };
  }
  const km = who === "new" ? 5 : who === "some" ? 10 : 21;
  if (where === "india") {
    const id = `v-${km}`;
    const name = priceOf(id)?.pkg.name ?? "Virtual Run";
    return {
      id,
      title: `Virtual Run: ${name}, ${km} km`,
      why: "Run it anywhere in India, any day from 1 to 7 February 2027. Your medal and goodie bag are shipped to you.",
      href: `/book/details?run=virtual&distance=${km}#booking`,
    };
  }
  const tier = goal === "fun" ? "basic" : goal === "medal" ? "standard" : "premium";
  const label = tier[0].toUpperCase() + tier.slice(1);
  const why =
    tier === "basic"
      ? "An untimed fun run behind the Stallion, with T-shirt, breakfast and refreshments."
      : tier === "standard"
        ? "Timed, with a finisher's medal, certificate, goodie bag and a workshop."
        : "Everything in Standard, plus your BIB delivered home, a health check-up and an engraved metal bottle.";
  return {
    id: `${tier}-${km}`,
    title: `Race Day: ${km} km ${label}`,
    why: `${why} Sunday 14 March 2027 in Hyderabad.`,
    href: `/book/details?run=race&distance=${km}&package=${tier}#booking`,
  };
}

/**
 * "Not sure? Pick my run" (developer guide 4.5 and 7): three quick questions
 * that end on one recommended package, with a button that opens the booking
 * form with it already chosen.
 */
export function PickMyRun({ onBook }: { onBook?: () => void }) {
  const [answers, setAnswers] = useState<{ who?: Who; where?: Where; goal?: Goal }>({});
  const kid = answers.who === "kid";
  const steps = kid ? QUESTIONS.slice(0, 1) : answers.where === "india" ? QUESTIONS.slice(0, 2) : QUESTIONS;
  const step = steps.findIndex((q) => !answers[q.key]);
  const done = step === -1;
  const result = done ? recommend(answers.who!, answers.where ?? "hyd", answers.goal ?? "fun") : null;
  const price = result ? priceOf(result.id) : null;
  // The button just pressed is gone with its question: the keyboard goes on from the next one.
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else box.current?.focus();
  }, [step]);
  useEffect(() => {
    if (result) track("quiz_complete", { recommended: result.id, who: answers.who, where: answers.where, goal: answers.goal });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per finished quiz
  }, [result?.id]);

  return (
    <div ref={box} tabIndex={-1} className="flex flex-col gap-6 border-2 border-[#3b1f8e] p-6 outline-none sm:p-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pr-8">
        <p className="label m-0 text-gold">Not sure? Pick my run</p>
        {!done && (
          <p className="m-0 text-sm text-ink/60">
            Question {step + 1} of {steps.length}
          </p>
        )}
      </div>

      {!done ? (
        <fieldset className="m-0 flex flex-col gap-4 border-0 p-0">
          <legend className="display m-0 mb-4 p-0 text-[clamp(28px,2.4vw,46px)] leading-[1.05] tracking-[-0.02em]">{steps[step].title}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {steps[step].options.map(([value, text]) => (
              <button
                key={value}
                type="button"
                onClick={() => setAnswers((a) => ({ ...a, [steps[step].key]: value }))}
                className="min-h-14 cursor-pointer border-2 border-[#3b1f8e]/40 bg-transparent px-5 py-4 text-left text-lg leading-snug text-ink transition-colors hover:border-[#3b1f8e] hover:bg-[#3b1f8e] hover:text-[#f8f3fe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                {text}
              </button>
            ))}
          </div>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setAnswers((a) => {
                const prev = steps[step - 1].key;
                const next = { ...a };
                delete next[prev];
                return next;
              })}
              className="w-fit cursor-pointer border-0 bg-transparent p-0 text-base text-ink/70 underline underline-offset-4"
            >
              Back
            </button>
          )}
        </fieldset>
      ) : (
        result && (
          <div role="status" className="flex flex-col gap-4">
            <p className="m-0 text-base text-ink/60">We recommend</p>
            <p className="display m-0 text-[clamp(32px,3vw,58px)] leading-[1.02] tracking-[-0.02em]">{result.title}</p>
            <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">{result.why}</p>
            {price && (
              <p className="m-0 text-2xl font-bold tabular-nums">
                {result.id.startsWith("stud-") ? "From " : ""}
                {rupees(price.pkg.price)} <span className="text-base font-normal text-ink/60">+ GST</span>
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href={result.href}
                onClick={onBook}
                className="cta inline-flex min-h-14 items-center bg-[#c6f432] px-8 text-[1.1rem] text-[#1e1146] no-underline transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe]"
              >
                Book this run
              </Link>
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="cursor-pointer border-0 bg-transparent p-0 text-base text-ink/70 underline underline-offset-4"
              >
                Start again
              </button>
            </div>
            <p className="m-0 text-sm text-ink/60">You can change the distance or package on the booking form.</p>
          </div>
        )
      )}
    </div>
  );
}

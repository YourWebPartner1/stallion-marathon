"use client";

import { useEffect } from "react";
import Link from "next/link";
import { site } from "@/lib/content";
import { reportClientError } from "@/lib/report-client";

/**
 * When a page breaks, visitors get this instead of a blank screen: a short
 * apology, Try again, and ways to reach the team. The error is reported to
 * the server so the team hears about it.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : undefined;

  useEffect(() => {
    const e = error instanceof globalThis.Error ? error : null;
    reportClientError(e?.message ?? String(error), { digest, stack: e?.stack, source: "error page" });
  }, [error, digest]);

  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[max(120px,9.44vw)]">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 border-t border-ink/25 pt-8">
          <p className="label m-0 text-gold">Something went wrong</p>
          <h1 className="display m-0 text-[clamp(36px,3.6vw,68px)] leading-[1.05]">A stumble on the track.</h1>
          <p className="m-0 text-lg leading-[1.45] text-ink/80">
            This page did not load properly. Please try again. If it keeps happening, our team has already been told, and you can reach us below.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => retry()}
              className="label cursor-pointer border-0 bg-[#c6f432] px-6 py-4 text-[0.8rem] font-bold text-[#1e1146] transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe]"
            >
              Try again
            </button>
            <Link href="/" className="label inline-flex items-center border border-ink/40 px-6 py-4 text-[0.8rem] text-ink no-underline transition-colors hover:bg-ink hover:text-navy">
              Back to home
            </Link>
          </div>
          <p className="m-0 text-sm text-ink/60">
            Paid already? Your booking is safe; check your email or write to{" "}
            <a href={`mailto:${site.email}`} className="underline">
              {site.email}
            </a>
            . WhatsApp {site.whatsappDisplay}.{digest ? ` Reference: ${digest}` : ""}
          </p>
        </div>
      </section>
    </div>
  );
}

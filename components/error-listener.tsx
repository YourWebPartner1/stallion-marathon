"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/report-client";

/**
 * Reports script errors that happen outside a page render (a button handler,
 * a failed promise) on our own pages. Errors from browser extensions or other
 * sites' scripts are ignored, so the team only hears about the website.
 */
export function ErrorListener() {
  useEffect(() => {
    const own = (file?: string) => !file || file.startsWith(window.location.origin);
    const onError = (e: ErrorEvent) => {
      if (!e.message || !own(e.filename) || /ResizeObserver loop|Script error\.?$/i.test(e.message)) return;
      reportClientError(e.message, { stack: e.error?.stack, source: "script error" });
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason;
      const message = r instanceof Error ? r.message : String(r ?? "");
      if (!message || /abort|cancel/i.test(message) || (r instanceof Error && r.stack && !r.stack.includes(window.location.origin))) return;
      reportClientError(message, { stack: r instanceof Error ? r.stack : undefined, source: "unhandled promise" });
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}

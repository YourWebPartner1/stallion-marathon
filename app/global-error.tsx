"use client";

import { useEffect } from "react";
import { reportClientError } from "@/lib/report-client";

/**
 * The last safety net: if even the site's frame (header, footer) fails, this
 * plain page shows instead. It has to bring its own <html> and styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : undefined;

  useEffect(() => {
    const e = error instanceof globalThis.Error ? error : null;
    reportClientError(e?.message ?? String(error), { digest, stack: e?.stack, source: "global error page" });
  }, [error, digest]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#f8f3fe", color: "#1e1146", fontFamily: "Arial, Helvetica, sans-serif" }}>
        <title>Something went wrong | Stallion Marathon</title>
        <main style={{ maxWidth: 560, padding: 24 }}>
          <p style={{ margin: 0, letterSpacing: 3, fontSize: 12, color: "#b8860b", textTransform: "uppercase" }}>Stallion Marathon</p>
          <h1 style={{ margin: "12px 0", fontSize: 36, lineHeight: 1.1 }}>A stumble on the track.</h1>
          <p style={{ margin: "0 0 20px", fontSize: 17, lineHeight: 1.5 }}>The website did not load properly. Please try again in a moment. Our team has been told.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ border: 0, background: "#c6f432", color: "#1e1146", padding: "14px 24px", fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", cursor: "pointer" }}
          >
            Try again
          </button>
          <p style={{ marginTop: 20, fontSize: 14, color: "#6b5a99" }}>
            Paid already? Your booking is safe. Write to support@stallionmarathon.com or WhatsApp +91 70757 01406.{digest ? ` Reference: ${digest}` : ""}
          </p>
        </main>
      </body>
    </html>
  );
}

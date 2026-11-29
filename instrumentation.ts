import type { Instrumentation } from "next";

/**
 * Every error the server catches (a page that fails to render, a crash in an
 * API route) is reported through lib/monitor.ts: one [ALERT] line in the logs,
 * and an email to the team once email is set up.
 */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("@/lib/monitor");
  const message = err instanceof Error ? err.message : String(err);
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest) : undefined;
  await reportError({
    source: "server",
    message,
    // The path without its query, which can carry an order number.
    path: request.path.split("?")[0],
    digest,
    extra: { method: request.method, route: context.routePath, kind: context.routeType },
  });
};

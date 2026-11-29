import { site } from "@/lib/content";
import { reportError } from "@/lib/monitor";
import { allow, clientIp } from "@/lib/rate-limit";

/**
 * Receives errors that happened in a visitor's browser (from the error page
 * and the page-wide error listener) and reports them like server errors.
 * Only from our own pages, small, and limited per visitor.
 */
export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from && from !== new URL(request.url).origin && from !== new URL(site.url).origin) return new Response(null, { status: 403 });
  if (!allow(`client-error:${clientIp(request)}`, 10, 60_000)) return new Response(null, { status: 429 });
  if (Number(request.headers.get("content-length") ?? 0) > 4_000) return new Response(null, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  // Robot browsers (deploy screenshots, search crawlers, speed tests) are not visitors: no alert for them.
  const agent = request.headers.get("user-agent") ?? "";
  if (/HeadlessChrome|bot|crawler|spider|Lighthouse|PageSpeed|Chrome-Lighthouse|vercel|Prerender|PhantomJS|Puppeteer|Playwright/i.test(agent))
    return new Response(null, { status: 204 });
  const text = (k: string, n: number) => String(body[k] ?? "").slice(0, n);
  const message = text("message", 500);
  if (!message) return new Response(null, { status: 400 });

  await reportError({
    source: "browser",
    message,
    path: text("path", 200).split("?")[0] || undefined,
    digest: text("digest", 60) || undefined,
    extra: {
      kind: text("source", 40) || undefined,
      browser: (request.headers.get("user-agent") ?? "").slice(0, 160),
      stack: text("stack", 600) || undefined,
    },
  });
  return new Response(null, { status: 204 });
}

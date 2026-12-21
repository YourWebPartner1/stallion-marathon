import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { allow } from "@/lib/rate-limit";

/**
 * Publishes the site again so saved prices and the banner go live: calls the
 * Vercel deploy hook (VERCEL_DEPLOY_HOOK_URL). The build copies in the saved
 * settings; the current site stays live until the new one is ready (about 2 minutes).
 */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  // The FAQs and NGO page has its own Publish button: go back there.
  const form = await request.formData().catch(() => null);
  const page = form?.get("from") === "content" ? "content" : "settings";
  const back = (q: string) => new Response(null, { status: 303, headers: { Location: `${here}/admin/${page}${q}` } });
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?msg=signin");
  const hook = (process.env.VERCEL_DEPLOY_HOOK_URL ?? "").trim();
  if (!hook.startsWith("https://")) return back("?msg=nohook");
  if (!allow("publish", 1, 3 * 60_000)) return back("?msg=publishwait");
  const res = await fetch(hook, { method: "POST" }).catch(() => null);
  return back(res?.ok ? "?msg=publishing" : "?msg=publishfailed");
}

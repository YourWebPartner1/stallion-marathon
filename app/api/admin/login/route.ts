import { ADMIN_COOKIE, SESSION_HOURS, adminIsSetUp, newSession, passwordMatches } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { reportError } from "@/lib/monitor";
import { allow, clientIp } from "@/lib/rate-limit";

/** The admin login form posts here; success sets the session cookie and goes to /admin. */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const back = (q = "", cookie?: string) =>
    new Response(null, { status: 303, headers: { Location: `/admin${q}`, ...(cookie ? { "Set-Cookie": cookie } : {}) } });
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!adminIsSetUp()) return back("?error=setup");

  const ip = clientIp(request);
  // 5 tries per 15 minutes per visitor: enough for typos, too slow for guessing.
  if (!allow(`admin-login:${ip}`, 5, 15 * 60_000)) return back("?error=wait");

  const form = await request.formData().catch(() => null);
  const typed = String(form?.get("password") ?? "").slice(0, 200);
  if (!passwordMatches(typed)) {
    await reportError({ source: "admin", path: "/admin", message: "Wrong admin password entered", extra: { ip } });
    return back("?error=wrong");
  }

  const secure = here.startsWith("https://") ? "; Secure" : "";
  return back("", `${ADMIN_COOKIE}=${encodeURIComponent(newSession())}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secure}`);
}

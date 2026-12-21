import { checkLink, newRunnerSession, RUNNER_COOKIE, SESSION_DAYS } from "@/lib/runner-auth";

/** Opens a sign-in link: sets the My Run cookie, then shows My Run. */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const email = checkLink(q.get("e") ?? "", q.get("x") ?? "", q.get("t") ?? "");
  const to = new URL(email ? "/my-run" : "/my-run?expired=1", request.url);
  const res = Response.redirect(to, 303);
  const headers = new Headers(res.headers);
  if (email) {
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    headers.append("Set-Cookie", `${RUNNER_COOKIE}=${encodeURIComponent(newRunnerSession(email))}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; SameSite=Lax${secure}`);
  }
  return new Response(null, { status: 303, headers });
}

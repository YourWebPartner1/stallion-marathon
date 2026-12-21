import { RUNNER_COOKIE } from "@/lib/runner-auth";

/** Signs out of My Run. */
export function POST(request: Request) {
  return new Response(null, {
    status: 303,
    headers: { Location: new URL("/my-run", request.url).toString(), "Set-Cookie": `${RUNNER_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax` },
  });
}

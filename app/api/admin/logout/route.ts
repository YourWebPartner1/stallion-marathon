import { ADMIN_COOKIE } from "@/lib/admin-auth";

/** Signs the team member out: clears the session cookie and returns to the login. */
export async function POST() {
  return new Response(null, { status: 303, headers: { Location: "/admin", "Set-Cookie": `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0` } });
}

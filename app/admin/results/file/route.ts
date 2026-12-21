import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { getResult } from "@/lib/store";
import { readUpload } from "@/lib/uploads";

/** A result's screenshot, for the team only: /admin/results/file?row=<row>. */
export async function GET(request: Request) {
  if (!isValidSession(sessionFromRequest(request))) return new Response("Please sign in.", { status: 401 });
  const r = await getResult(new URL(request.url).searchParams.get("row") ?? "");
  const f = r?.file ? await readUpload(r.file) : null;
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(f.body, { headers: { "Content-Type": f.contentType, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } });
}

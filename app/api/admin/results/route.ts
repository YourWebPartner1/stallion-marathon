import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { sendMail } from "@/lib/mail";
import { reviewedEmail } from "@/lib/results";
import { getResult, saveResult } from "@/lib/store";

/** The team approves or rejects a Virtual Run result; the runner is emailed either way. */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const from = request.headers.get("origin") ?? "";
  const back = (q: string) => new Response(null, { status: 303, headers: { Location: `${here}/admin/results${q}` } });
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?msg=signin");
  const f = await request.formData();
  const row = String(f.get("row") ?? "");
  const action = String(f.get("action") ?? "");
  const reason = String(f.get("reason") ?? "").trim().slice(0, 200);
  const r = await getResult(row);
  if (!r || !["approve", "reject"].includes(action)) return back("?msg=missing");
  if (action === "reject" && !reason) return back("?msg=reason");
  const next = { ...r, status: action === "approve" ? ("approved" as const) : ("rejected" as const), reason: action === "reject" ? reason : undefined, reviewedAt: new Date().toISOString() };
  await saveResult(next);
  await sendMail(reviewedEmail(next)).catch(() => {});
  return back(`?msg=${action === "approve" ? "approved" : "rejected"}`);
}

import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { site } from "@/lib/content";
import { sendMail } from "@/lib/mail";
import { coordinatorEmail, newSchoolCode, newSchoolKey } from "@/lib/schools-groups";
import { getSchool, saveSchool } from "@/lib/store";

/** The team adds a school or college: it gets a link for students and a private page for its coordinator (emailed). */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const back = (q: string) => new Response(null, { status: 303, headers: { Location: `${here}/admin/schools${q}` } });
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?msg=signin");
  const f = await request.formData();
  const t = (k: string, n: number) => String(f.get(k) ?? "").trim().slice(0, n);
  const name = t("name", 120);
  const coordinator = t("coordinator", 100);
  const email = t("email", 120).toLowerCase();
  if (name.length < 3 || coordinator.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return back("?msg=missing");
  let code = newSchoolCode();
  while (await getSchool(code)) code = newSchoolCode();
  const school = { code, name, city: t("city", 60) || undefined, coordinator, email, phone: t("phone", 20) || undefined, key: newSchoolKey(), at: new Date().toISOString() };
  await saveSchool(school);
  const base = process.env.VERCEL === "1" ? site.url : here;
  const res = await sendMail(coordinatorEmail(school, base)).catch(() => null);
  return back(`?msg=${res?.sent || res?.preview ? "added" : "added-nomail"}&code=${code}`);
}

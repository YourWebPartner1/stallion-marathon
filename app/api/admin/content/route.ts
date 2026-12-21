import { isValidSession, sessionFromRequest } from "@/lib/admin-auth";
import { faqDefaults, ngoPartnerDefaults, site } from "@/lib/content";
import { getSettings, saveSettings, type SiteSettings } from "@/lib/store";

const clean = (v: FormDataEntryValue | null, max: number) =>
  String(v ?? "")
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);

/** Saves /admin/content: FAQ wording, hidden and added questions, and NGO partner text. They go live on Publish. */
export async function POST(request: Request) {
  const here = new URL(request.url).origin;
  const back = (q: string) => new Response(null, { status: 303, headers: { Location: `${here}/admin/content${q}` } });
  const from = request.headers.get("origin") ?? "";
  if (from !== here && from !== new URL(site.url).origin) return new Response("Forbidden", { status: 403 });
  if (!isValidSession(sessionFromRequest(request))) return back("?msg=signin");
  const f = await request.formData();
  const before = await getSettings();
  const changes: string[] = [];

  const faq: NonNullable<SiteSettings["faq"]> = {};
  faqDefaults.forEach((g, gi) =>
    g.items.forEach((item, ii) => {
      const q = clean(f.get(`q:${gi}:${ii}`), 200);
      const a = clean(f.get(`a:${gi}:${ii}`), 1500);
      const hidden = f.get(`hide:${gi}:${ii}`) === "on";
      const edit = { q: q && q !== item.q ? q : undefined, a: a && a !== item.a ? a : undefined, hidden: hidden || undefined };
      if (edit.q || edit.a || edit.hidden) faq[item.q] = edit;
      if (JSON.stringify(edit) !== JSON.stringify(before.faq?.[item.q] ?? { q: undefined, a: undefined, hidden: undefined }))
        changes.push(`FAQ "${item.q.slice(0, 50)}": ${hidden ? "hidden" : edit.q || edit.a ? "edited" : "back to the site's wording"}`);
    }),
  );

  const groups = faqDefaults.map((g) => g.group);
  const faqAdded: NonNullable<SiteSettings["faqAdded"]> = [];
  for (let i = 0; i < 40; i++) {
    if (!f.has(`newq:${i}`)) continue;
    if (f.get(`newdel:${i}`) === "on") continue;
    const q = clean(f.get(`newq:${i}`), 200);
    const a = clean(f.get(`newa:${i}`), 1500);
    const group = String(f.get(`newg:${i}`) ?? "");
    if (!q && !a) continue;
    if (!q || !a) return back("?msg=half");
    faqAdded.push({ group: groups.includes(group) ? group : groups[0], q, a });
  }
  if (JSON.stringify(faqAdded) !== JSON.stringify(before.faqAdded ?? [])) changes.push(`Added questions: ${faqAdded.length}`);

  const ngo: NonNullable<SiteSettings["ngo"]> = {};
  for (const [i, n] of ngoPartnerDefaults.entries()) {
    const about = clean(f.get(`about:${i}`), 400);
    const url = clean(f.get(`url:${i}`), 200);
    if (url && !/^https:\/\/[^\s]+\.[^\s]+$/.test(url)) return back("?msg=badurl");
    const edit = { about: about && about !== n.about ? about : undefined, url: url && url !== n.url ? url : undefined };
    if (edit.about || edit.url) ngo[n.name] = edit;
    if (JSON.stringify(edit) !== JSON.stringify(before.ngo?.[n.name] ?? { about: undefined, url: undefined })) changes.push(`NGO ${n.name}: edited`);
  }

  if (!changes.length) return back("?msg=nochange");
  const at = new Date().toISOString();
  await saveSettings({
    ...before,
    faq,
    faqAdded,
    ngo,
    updatedAt: at,
    history: [{ at, what: changes.join("; ").slice(0, 600) }, ...(before.history ?? [])].slice(0, 20),
  });
  return back("?msg=saved");
}

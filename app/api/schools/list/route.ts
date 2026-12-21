import { esc, shell } from "@/lib/booking-email";
import { site } from "@/lib/content";
import { sendMail, teamAddress } from "@/lib/mail";
import { allow, clientIp } from "@/lib/rate-limit";
import { parseList } from "@/lib/schools-groups";
import { getSchool, saveSchool } from "@/lib/store";

/** A coordinator sends a class list (CSV): kept with the school and emailed to the team, as a CSV file. */
export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  if (!allow(`classlist:${clientIp(request)}`, 10, 60 * 60_000)) return Response.json({ error: "Too many tries. Please wait a while." }, { status: 429 });
  let body: { code?: unknown; k?: unknown; csv?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const s = await getSchool(String(body.code ?? ""));
  if (!s || String(body.k ?? "") !== s.key) return Response.json({ error: "This link doesn't work. Please use the link from your email." }, { status: 403 });
  const raw = String(body.csv ?? "").slice(0, 300_000);
  const rows = parseList(raw);
  const header = rows[0] && /name/i.test(rows[0][0] ?? "") ? rows[0] : null;
  const students = header ? rows.slice(1) : rows;
  if (!students.length) return Response.json({ error: "We could not find any students in that list." }, { status: 400 });
  if (students.length > 500) return Response.json({ error: "Please send up to 500 students at a time." }, { status: 400 });
  const csv = [header ?? ["Name", "Class", "Date of birth", "T-shirt", "Parent phone"], ...students].map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const at = new Date().toISOString();
  await saveSchool({ ...s, lists: [...(s.lists ?? []), { at, rows: students.length, csv }].slice(-20) });
  const preview = students
    .slice(0, 15)
    .map((r) => `<tr>${r.map((c) => `<td style="padding:4px 8px;border-bottom:1px solid #ddd">${esc(c)}</td>`).join("")}</tr>`)
    .join("");
  await sendMail({
    to: teamAddress(),
    subject: `Class list: ${students.length} students from ${s.name}`,
    html: shell(
      `${students.length} students from ${s.name}`,
      `<p style="margin:0 0 12px"><strong>${esc(s.name)}</strong>${s.city ? `, ${esc(s.city)}` : ""} sent a class list of <strong>${students.length}</strong> students. Coordinator: ${esc(s.coordinator)}, ${esc(s.email)}${s.phone ? `, ${esc(s.phone)}` : ""}.</p>
<p style="margin:0 0 12px">The full list is attached (CSV). Next step: send the school one invoice.</p>
<table style="border-collapse:collapse;font-size:13px">${preview}</table>${students.length > 15 ? `<p style="margin:8px 0 0">…and ${students.length - 15} more in the file.</p>` : ""}`,
    ),
    text: `${s.name} sent a class list of ${students.length} students. Coordinator: ${s.coordinator}, ${s.email}. The list is attached.`,
    replyTo: s.email,
    attachments: [{ filename: `class-list-${s.code}-${at.slice(0, 10)}.csv`, content: Buffer.from(`﻿${csv}`, "utf8"), contentType: "text/csv" }],
  }).catch(() => {});
  return Response.json({ ok: true, rows: students.length });
}

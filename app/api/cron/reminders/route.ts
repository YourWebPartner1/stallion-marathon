import { sendMail, teamAddress } from "@/lib/mail";
import { reportError } from "@/lib/monitor";
import { indiaToday, recipients, reminderEmail, reminders } from "@/lib/reminders";
import { claimOnce, listBookings, releaseOnce } from "@/lib/store";

export const maxDuration = 300;

/**
 * Daily job (vercel.json, 00:00 UTC = 5:30 AM India): sends the reminder emails
 * due today. Vercel calls it with the CRON_SECRET; nobody else can.
 * On a test machine, ?today=2027-01-25 tries a given day.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const onVercel = process.env.VERCEL === "1";
  if (onVercel ? !secret || request.headers.get("authorization") !== `Bearer ${secret}` : secret && request.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json({ error: "Not allowed." }, { status: 401 });

  const asked = new URL(request.url).searchParams.get("today");
  const today = !onVercel && asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : indiaToday();
  const due = reminders.filter((r) => r.on === today);
  if (!due.length) return Response.json({ today, sent: 0, note: "No reminders due today." });

  const bookings = await listBookings();
  const report: { id: string; sent: number; skipped: number; failed: number }[] = [];
  for (const r of due) {
    const row = { id: r.id, sent: 0, skipped: 0, failed: 0 };
    for (const to of recipients(bookings, r.chapter)) {
      const key = `reminder:${r.id}:${to.email}`;
      if (!(await claimOnce(key))) {
        row.skipped++;
        continue;
      }
      try {
        const res = await sendMail(reminderEmail(r, to));
        // On a test machine, mail is saved to a file instead of sent: count that as sent.
        if (res.sent || (!onVercel && res.preview)) row.sent++;
        else {
          row.failed++;
          await releaseOnce(key);
        }
      } catch (err) {
        row.failed++;
        await releaseOnce(key);
        await reportError({ source: "server", path: "/api/cron/reminders", message: `Reminder ${r.id} failed: ${err instanceof Error ? err.message : err}` });
      }
    }
    report.push(row);
  }
  const total = report.reduce((n, r) => n + r.sent, 0);
  if (total || report.some((r) => r.failed)) {
    await sendMail({
      to: teamAddress(),
      subject: `Reminders sent today: ${total}`,
      text: report.map((r) => `${r.id}: ${r.sent} sent, ${r.skipped} already sent, ${r.failed} failed`).join("\n"),
      html: `<p style="font-family:Arial,sans-serif">${report.map((r) => `${r.id}: ${r.sent} sent, ${r.skipped} already sent, ${r.failed} failed`).join("<br>")}</p>`,
    }).catch(() => {});
  }
  return Response.json({ today, report });
}

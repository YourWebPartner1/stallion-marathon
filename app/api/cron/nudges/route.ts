import { cashfree, type CashfreeOrder } from "@/lib/cashfree";
import { sendMail } from "@/lib/mail";
import { reportError } from "@/lib/monitor";
import { NUDGE_AFTER_MS, NUDGE_WITHIN_MS, nudgeEmail, toNudge } from "@/lib/nudges";
import { claimOnce, listBookings, listStarted, releaseOnce } from "@/lib/store";

export const maxDuration = 300;

/**
 * Daily job (vercel.json, 04:30 UTC = 10 AM India): the abandoned-booking
 * reminder. Emails each person who opened a payment 1 to 48 hours ago and has
 * not paid since, once per email address. Vercel calls it with the CRON_SECRET.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const onVercel = process.env.VERCEL === "1";
  if (onVercel ? !secret || request.headers.get("authorization") !== `Bearer ${secret}` : secret && request.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json({ error: "Not allowed." }, { status: 401 });

  const now = Date.now();
  const people = toNudge(await listStarted(now - NUDGE_WITHIN_MS, now - NUDGE_AFTER_MS), await listBookings());
  const out = { checked: people.length, sent: 0, paidMeanwhile: 0, already: 0, failed: 0 };
  for (const o of people) {
    // Cashfree has the last word: the payment may have gone through without our notice yet.
    const status = await cashfree<CashfreeOrder>(`/orders/${encodeURIComponent(o.orderId)}`, { method: "GET" })
      .then((r) => r.order_status)
      .catch(() => "UNKNOWN");
    if (status === "PAID") {
      out.paidMeanwhile++;
      continue;
    }
    const key = `nudge:${o.email}`;
    if (!(await claimOnce(key))) {
      out.already++;
      continue;
    }
    try {
      const res = await sendMail(nudgeEmail(o));
      if (res.sent || (!onVercel && res.preview)) out.sent++;
      else {
        out.failed++;
        await releaseOnce(key);
      }
    } catch (err) {
      out.failed++;
      await releaseOnce(key);
      await reportError({ source: "server", path: "/api/cron/nudges", message: `Reminder email failed: ${err instanceof Error ? err.message : err}` });
    }
  }
  return Response.json(out);
}

import { perEntryDonation } from "@/lib/content";
import { horsepower } from "@/lib/results";
import { listBookings, listResults } from "@/lib/store";

export type Team = { name: string; kind: "school" | "company"; runners: number; km: number; raised: number | null };

/** Teams need at least this many paid runners to be listed, so no single runner can be picked out. */
export const MIN_TEAM = 3;
const SCHOOL = /\b(school|college|university|institute|academy|vidyalaya|vidyalayam|high school|iit|iiit|nit|bits)\b/i;

/** The organisation a runner gave ("Organisation: …" in their booking notes). */
export const organisationOf = (extra?: string) => extra?.match(/Organisation(?: or team)?: (.*?)(?:, Notes:|$)/)?.[1]?.trim() ?? "";

const key = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(pvt|private|ltd|limited|llp|inc|the|india)\b\.?/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Company and school leaderboards (developer guide 4.7, P3): paid runners, and km from approved Virtual Run results. */
export async function teams(): Promise<Team[]> {
  const [rows, results] = await Promise.all([listBookings(), listResults().catch(() => [])]);
  const kmByRow = new Map(results.filter((r) => r.status === "approved").map((r) => [r.rowId, r]));
  const byKey = new Map<string, { names: Map<string, { n: number; at: string }>; runners: number; km: number }>();
  for (const b of rows) {
    if (b.status !== "paid") continue;
    const org = organisationOf(b.extra);
    const k = key(org);
    if (k.length < 2) continue;
    const t = byKey.get(k) ?? { names: new Map(), runners: 0, km: 0 };
    const seen = t.names.get(org);
    t.names.set(org, { n: (seen?.n ?? 0) + 1, at: seen && seen.at < b.at ? seen.at : b.at });
    t.runners++;
    const r = kmByRow.get(b.orderId);
    if (r && horsepower(r.distance, r.time) != null) t.km += Number((r.distance.match(/(\d+)\s*km total/) ?? r.distance.match(/(\d+)\s*km/))?.[1] ?? 0);
    byKey.set(k, t);
  }
  return [...byKey.values()]
    .filter((t) => t.runners >= MIN_TEAM)
    .map((t) => {
      // The spelling most runners used; on a tie, the first one booked.
      const name = [...t.names.entries()].sort((a, b) => b[1].n - a[1].n || a[1].at.localeCompare(b[1].at))[0][0];
      return { name, kind: SCHOOL.test(name) ? ("school" as const) : ("company" as const), runners: t.runners, km: t.km, raised: perEntryDonation == null ? null : t.runners * perEntryDonation };
    })
    .sort((a, b) => b.runners - a.runners || b.km - a.km || a.name.localeCompare(b.name));
}

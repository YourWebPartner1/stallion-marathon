import { trackerPackage } from "@/lib/bibs";
import { placeLimits } from "@/lib/content";
import { priceOf } from "@/lib/packages";
import { getSettings, listBookings } from "@/lib/store";

/** Place limits: the team's saved numbers (/admin/settings, live at once) over the defaults in lib/content.ts. */
async function limits(): Promise<Record<string, number | null>> {
  const saved = (await getSettings().catch(() => ({}) as { places?: Record<string, number | null> })).places ?? {};
  return { ...placeLimits, ...saved };
}

/**
 * Places left per package group (Basic, Premium, Mustang …), counting every
 * paid runner. Only groups with a limit are listed. Developer guide 6.
 */
export async function placesLeft(): Promise<Record<string, number>> {
  const used: Record<string, number> = {};
  for (const b of await listBookings()) {
    if (b.status !== "paid") continue;
    const p = priceOf(b.pkgId)?.pkg;
    if (!p) continue;
    const g = trackerPackage(p);
    used[g] = (used[g] ?? 0) + 1;
  }
  const out: Record<string, number> = {};
  for (const [g, limit] of Object.entries(await limits())) if (limit != null) out[g] = Math.max(0, limit - (used[g] ?? 0));
  return out;
}

/** Why these packages cannot be booked right now (sold out, or too few places for the group), or null. */
export async function placesProblem(pkgIds: string[]): Promise<string | null> {
  const want: Record<string, number> = {};
  const lim = await limits();
  for (const id of pkgIds) {
    const p = priceOf(id)?.pkg;
    if (!p) continue;
    const g = trackerPackage(p);
    if (lim[g] != null) want[g] = (want[g] ?? 0) + 1;
  }
  if (!Object.keys(want).length) return null;
  const left = await placesLeft();
  for (const [g, n] of Object.entries(want)) {
    const l = left[g] ?? 0;
    if (l <= 0) return `Sorry, ${g} is sold out. Please choose another package.`;
    if (l < n) return `Sorry, only ${l} ${g} ${l === 1 ? "place is" : "places are"} left. Please choose another package for the other runners.`;
  }
  return null;
}

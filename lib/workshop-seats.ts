import { currentWorkshop, pickableWorkshops, workshopCapacity } from "@/lib/package-logic";
import { listBookings } from "@/lib/store";

/**
 * Seats left in each workshop, counted as Maya's tracker counts them: every
 * paid booking's picks, and every paid Mustang booking in every workshop.
 */
export async function seatsLeft(): Promise<Record<string, number>> {
  const paid = (await listBookings()).filter((b) => b.status === "paid");
  const mustang = paid.filter((b) => b.pkgId === "mustang").length;
  const out: Record<string, number> = {};
  for (const w of pickableWorkshops) {
    // Mustang bookings are saved with every workshop listed; they are counted once, above.
    const picked = paid.filter((b) => b.pkgId !== "mustang" && b.workshops?.some((x) => currentWorkshop(x) === w)).length;
    out[w] = Math.max(0, workshopCapacity(w) - picked - mustang);
  }
  return out;
}

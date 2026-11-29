import { allow, clientIp } from "@/lib/rate-limit";
import { groupsAvailable } from "@/lib/store";
import { seatsLeft } from "@/lib/workshop-seats";

/** Seats left in each workshop, for the booking form's workshop picker. */
export async function GET(request: Request) {
  if (!allow(`seats:${clientIp(request)}`, 60, 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });
  if (!groupsAvailable()) return Response.json({ seats: null }, { headers: { "Cache-Control": "no-store" } });
  try {
    return Response.json({ seats: await seatsLeft() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ seats: null }, { headers: { "Cache-Control": "no-store" } });
  }
}

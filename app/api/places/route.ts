import { placesLeft } from "@/lib/inventory";
import { allow, clientIp } from "@/lib/rate-limit";
import { groupsAvailable } from "@/lib/store";

/** Places left per package group, for "Sold out" and "Only N left" on the pages. */
export async function GET(request: Request) {
  if (!allow(`places:${clientIp(request)}`, 60, 60_000)) return Response.json({ error: "Too many requests." }, { status: 429 });
  const headers = { "Cache-Control": "no-store" };
  if (!groupsAvailable()) return Response.json({ left: null }, { headers });
  try {
    return Response.json({ left: await placesLeft() }, { headers });
  } catch {
    return Response.json({ left: null }, { headers });
  }
}

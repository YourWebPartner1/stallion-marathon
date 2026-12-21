import { createHash } from "node:crypto";
import { site, stallionVote } from "@/lib/content";
import { allow, clientIp } from "@/lib/rate-limit";
import { addVote, claimOnce, voteCounts } from "@/lib/store";

/** Name-the-stallion vote (developer guide 7, P3): one vote per person a day. GET gives the counts. */
export async function GET() {
  if (!stallionVote.names.length) return Response.json({ error: "No vote right now." }, { status: 404 });
  return Response.json({ counts: await voteCounts() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  if (!stallionVote.names.length) return Response.json({ error: "No vote right now." }, { status: 404 });
  if (Date.now() > Date.parse(stallionVote.closes)) return Response.json({ error: "Voting has closed." }, { status: 400 });
  const ip = clientIp(request);
  if (!allow(`vote:${ip}`, 5, 60 * 60_000)) return Response.json({ error: "Too many tries. Please try later." }, { status: 429 });
  let name = "";
  try {
    name = String(((await request.json()) as { name?: unknown }).name ?? "");
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!stallionVote.names.includes(name)) return Response.json({ error: "Please pick one of the names." }, { status: 400 });
  // One vote a day per connection; only a hash of the address is kept.
  const who = createHash("sha256").update(`${ip}:${process.env.KV_REST_API_TOKEN ?? ""}`).digest("hex").slice(0, 24);
  const day = new Date().toISOString().slice(0, 10);
  if (!(await claimOnce(`vote:${day}:${who}`))) return Response.json({ error: "You have already voted today. Thank you!", counts: await voteCounts() }, { status: 409 });
  await addVote(name);
  return Response.json({ ok: true, counts: await voteCounts() });
}

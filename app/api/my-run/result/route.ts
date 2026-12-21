import { site } from "@/lib/content";
import { sendMail } from "@/lib/mail";
import { reportError } from "@/lib/monitor";
import { allow, clientIp } from "@/lib/rate-limit";
import { bookingsFor, distanceFor, receivedEmail, resultsWindow, validTime } from "@/lib/results";
import { runnerFromRequest } from "@/lib/runner-auth";
import { getResult, saveResult } from "@/lib/store";
import { allowedImage, saveUpload, uploadsAvailable } from "@/lib/uploads";

const MAX_BYTES = 3 * 1024 * 1024;

/** A runner sends (or changes) their Virtual Run result: run date, time, an optional app link and a screenshot. */
export async function POST(request: Request) {
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return Response.json({ error: "Invalid request." }, { status: 403 });
  const email = runnerFromRequest(request);
  if (!email) return Response.json({ error: "Please sign in again." }, { status: 401 });
  if (!allow(`result:${clientIp(request)}`, 10, 10 * 60_000)) return Response.json({ error: "Too many tries. Please wait a few minutes." }, { status: 429 });
  const w = resultsWindow();
  if (w !== "open") return Response.json({ error: w === "before" ? "Results open on 1 February 2027." : "The deadline to send results has passed." }, { status: 400 });
  if (!uploadsAvailable()) return Response.json({ error: "Uploads are not switched on yet. Please send your screenshot on WhatsApp." }, { status: 503 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const rowId = String(form.get("row") ?? "");
  const row = (await bookingsFor(email)).find((b) => b.orderId === rowId && b.chapter === "virtual");
  if (!row) return Response.json({ error: "We could not find that Virtual Run booking." }, { status: 404 });
  const before = await getResult(rowId);
  if (before?.status === "approved") return Response.json({ error: "This result is already approved." }, { status: 400 });

  const ranOn = String(form.get("ranOn") ?? "");
  const time = String(form.get("time") ?? "").trim();
  const link = String(form.get("link") ?? "").trim().slice(0, 300);
  if (!/^2027-02-0[1-7]$/.test(ranOn) && process.env.VERCEL === "1") return Response.json({ error: "The run date must be between 1 and 7 February 2027." }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ranOn)) return Response.json({ error: "Please give the date you ran." }, { status: 400 });
  if (!validTime(time)) return Response.json({ error: "Please give your time as hours:minutes:seconds, for example 0:58:30." }, { status: 400 });
  if (link && !/^https:\/\/\S+$/.test(link)) return Response.json({ error: "The app link must start with https://" }, { status: 400 });

  const shot = form.get("shot");
  let file = before?.file;
  if (shot instanceof File && shot.size > 0) {
    if (!allowedImage(shot.type)) return Response.json({ error: "Please send a JPG, PNG or WebP picture." }, { status: 400 });
    if (shot.size > MAX_BYTES) return Response.json({ error: "That picture is too large. Please send one under 3 MB." }, { status: 400 });
    try {
      file = await saveUpload(new Uint8Array(await shot.arrayBuffer()), shot.type);
    } catch (err) {
      await reportError({ source: "server", path: "/api/my-run/result", message: `Upload failed: ${err instanceof Error ? err.message : err}` });
      return Response.json({ error: "We could not save your picture. Please try again." }, { status: 502 });
    }
  }
  if (!file) return Response.json({ error: "Please add a screenshot of your run." }, { status: 400 });

  const result = {
    rowId,
    order: row.order ?? row.orderId.split("#")[0],
    ref: row.ref,
    email,
    runner: row.runner,
    pkgId: row.pkgId,
    distance: distanceFor(row.pkgId),
    ranOn,
    time,
    link: link || undefined,
    file,
    status: "pending" as const,
    at: new Date().toISOString(),
  };
  await saveResult(result);
  await sendMail(receivedEmail(result)).catch(() => {});
  return Response.json({ ok: true });
}

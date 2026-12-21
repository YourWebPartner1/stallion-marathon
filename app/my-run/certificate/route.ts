import { certificatePdf } from "@/lib/certificate";
import { runnerFromRequest } from "@/lib/runner-auth";
import { getResult } from "@/lib/store";

/** The certificate PDF, for the signed-in runner's own approved result: /my-run/certificate?row=<row>. */
export async function GET(request: Request) {
  const email = runnerFromRequest(request);
  if (!email) return Response.redirect(new URL("/my-run", request.url), 303);
  const row = new URL(request.url).searchParams.get("row") ?? "";
  const r = await getResult(row);
  if (!r || r.email !== email || r.status !== "approved") return new Response("No approved result for this booking yet.", { status: 404 });
  const pdf = await certificatePdf(r);
  const safe = r.runner.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "runner";
  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="Stallion-Marathon-certificate-${safe}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

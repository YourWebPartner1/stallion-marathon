import { ImageResponse } from "next/og";
import { crestDataUrl } from "@/lib/card-art";
import { priceOf } from "@/lib/packages";
import { bookingsFor } from "@/lib/results";
import { runnerFromRequest } from "@/lib/runner-auth";

/**
 * The Stallion ID card (developer guide 7, P3): a picture card for the signed-in
 * runner's own booking, /my-run/id-card?row=<row>. Name, run and BIB or booking number.
 */
export async function GET(request: Request) {
  const email = runnerFromRequest(request);
  if (!email) return Response.redirect(new URL("/my-run", request.url), 303);
  const row = new URL(request.url).searchParams.get("row") ?? "";
  const b = (await bookingsFor(email)).find((x) => x.orderId === row);
  if (!b) return new Response("Not found", { status: 404 });
  const pkg = priceOf(b.pkgId)?.pkg;
  const virtual = b.chapter === "virtual";
  const run = virtual ? `${pkg?.name ?? b.pkgName} · ${pkg?.detail ?? ""}` : pkg?.name ?? b.pkgName;
  const crest = await crestDataUrl();
  const name = b.runner.length > 26 ? `${b.runner.slice(0, 25)}…` : b.runner;
  const res = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#1e1146", padding: 28, fontFamily: "serif" }}>
        <div style={{ flex: 1, display: "flex", border: "3px solid #f2b705", padding: 48, gap: 48, background: "linear-gradient(150deg, #3b1f8e 0%, #1e1146 75%)", color: "#f8f3fe" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", width: 250 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a picture card made by next/og */}
            {crest ? <img src={crest} width={250} height={76} alt="" style={{ objectFit: "contain" }} /> : <div style={{ display: "flex" }} />}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", background: "#f2b705", color: "#1e1146", padding: "18px 24px", width: 250 }}>
              <div style={{ display: "flex", fontSize: 22, letterSpacing: 4 }}>{b.bib ? "BIB" : "BOOKING"}</div>
              <div style={{ display: "flex", fontSize: b.bib ? 64 : 28, fontWeight: 700, whiteSpace: "nowrap" }}>{b.bib ? String(b.bib) : b.ref}</div>
            </div>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", fontSize: 26, letterSpacing: 6, color: "#f2b705" }}>STALLION MARATHON · CHAPTER I</div>
              <div style={{ display: "flex", fontSize: 30, letterSpacing: 4, color: "#f2b705" }}>STALLION ID</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", fontSize: 76, lineHeight: 1, fontWeight: 700 }}>{name}</div>
              <div style={{ display: "flex", fontSize: 38 }}>{run}</div>
              <div style={{ display: "flex", fontSize: 28, color: "#f8f3fe", opacity: 0.8 }}>
                {virtual ? "Virtual Run · 1 to 7 February 2027" : "Race Day · 14 March 2027 · Hyderabad"}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26 }}>
              <div style={{ display: "flex", fontStyle: "italic", color: "#f2b705" }}>How&apos;s your horsepower?</div>
              <div style={{ display: "flex" }}>stallionmarathon.com</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1400, height: 800 },
  );
  res.headers.set("Cache-Control", "private, no-store");
  if (new URL(request.url).searchParams.get("download") === "1") res.headers.set("Content-Disposition", `attachment; filename="stallion-id-${b.ref}.png"`);
  return res;
}

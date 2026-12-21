import { ImageResponse } from "next/og";
import { horsepower } from "@/lib/results";
import { runnerFromRequest } from "@/lib/runner-auth";
import { getResult } from "@/lib/store";

/** The horsepower card (developer guide 7, P3): a square picture of an approved result's score, to share. */
export async function GET(request: Request) {
  const email = runnerFromRequest(request);
  if (!email) return Response.redirect(new URL("/my-run", request.url), 303);
  const row = new URL(request.url).searchParams.get("row") ?? "";
  const r = await getResult(row);
  const hp = r && r.email === email && r.status === "approved" ? horsepower(r.distance, r.time) : null;
  if (!r || hp == null) return new Response("No approved result yet.", { status: 404 });
  const first = r.runner.split(" ")[0].slice(0, 20);
  const res = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "linear-gradient(160deg, #3b1f8e 0%, #1e1146 70%)", color: "#f8f3fe", fontFamily: "serif" }}>
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 8, color: "#f2b705" }}>STALLION MARATHON · CHAPTER I</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 54 }}>{first}&apos;s horsepower</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
            <div style={{ display: "flex", fontSize: 300, lineHeight: 1, fontWeight: 700, color: "#f2b705" }}>{hp}</div>
            <div style={{ display: "flex", fontSize: 90, paddingBottom: 36, fontWeight: 700 }}>HP</div>
          </div>
          <div style={{ display: "flex", fontSize: 40 }}>
            {r.distance.includes("50 km total") ? "50 km over two days" : r.distance} in {r.time} · Virtual Run 2027
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34 }}>
          <div style={{ display: "flex", fontStyle: "italic", color: "#f2b705" }}>How&apos;s your horsepower?</div>
          <div style={{ display: "flex" }}>stallionmarathon.com</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1080 },
  );
  res.headers.set("Cache-Control", "private, no-store");
  if (new URL(request.url).searchParams.get("download") === "1") res.headers.set("Content-Disposition", `attachment; filename="stallion-horsepower-${hp}.png"`);
  return res;
}

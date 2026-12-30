import { ImageResponse } from "next/og";

/**
 * Share card after booking (developer guide 4.13): /share-card?run=virtual or
 * ?run=race gives a square picture runners can post. No names or booking
 * details go in the address; it is the same card for everyone on that run.
 */
export function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const race = q.get("run") === "race";
  const download = q.get("download") === "1";
  const when = race ? "RACE DAY · 14 MARCH 2027 · HYDERABAD" : "VIRTUAL RUN · 1 TO 7 FEBRUARY 2027";
  const res = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "linear-gradient(160deg, #3b1f8e 0%, #1e1146 70%)",
          color: "#f8f3fe",
          fontFamily: "serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, letterSpacing: 8, color: "#f2b705" }}>STALLION MARATHON · CHAPTER I</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 118, lineHeight: 1, fontWeight: 700 }}>I&apos;m running</div>
          <div style={{ display: "flex", fontSize: 118, lineHeight: 1, fontWeight: 700 }}>for the Stallion.</div>
          <div style={{ display: "flex", marginTop: 20, fontSize: 34, letterSpacing: 3, color: "#c6f432" }}>{when}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 34 }}>
          <div style={{ display: "flex", fontStyle: "italic", color: "#f2b705" }}>How&apos;s your horsepower?</div>
          <div style={{ display: "flex" }}>stallionmarathon.com</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1080 },
  );
  if (download) res.headers.set("Content-Disposition", `attachment; filename="stallion-${race ? "race-day" : "virtual-run"}-card.png"`);
  res.headers.set("Cache-Control", "public, max-age=86400");
  return res;
}

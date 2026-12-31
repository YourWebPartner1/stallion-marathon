/**
 * The little stallion that runs along the foot of the inner pages (components/galloping-horse.tsx):
 * one stride of the hero's stallion and rider (lib/hero-run.ts), drawn small, 24 pictures in 6 columns and 4 rows.
 *
 *   node scripts/little-stallion.mjs      after scripts/hero-pack.mjs; writes public/hero/little-stallion-run.webp
 * The picture on the site was made with the stallion of 30 December 2026 (lib/hero-run.ts, lib/hero-pack.json,
 * public/hero/pack-layers.webp), which is newer than those files here; a run with these ones draws an older horse.
 */
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

registerHooks({
  resolve: (s, c, next) => (s.startsWith("@/") ? { url: pathToFileURL(s.slice(2)).href, shortCircuit: true } : next(s, c)),
  load: (u, c, next) => (u.endsWith("hero-pack.json") ? { format: "module", source: `export default ${readFileSync("lib/hero-pack.json", "utf8")}`, shortCircuit: true } : next(u, c)),
});
const { gait, hold, flow, body, flex, restOf } = await import("../lib/hero-run.ts");
const { pieces } = JSON.parse(readFileSync("lib/hero-pack.json", "utf8"));
const { data: art, info } = await sharp("public/hero/pack-layers.webp").ensureAlpha().raw().toBuffer({ resolveWithObject: true });

const FRAMES = 24, COLS = 6, BEAT = 9.2, STRIDE = (2 * Math.PI) / BEAT, PARTS = ["horseHind", "~horseShin", "~horseNear", "horse", "horseShin", "horseNear"];
// The part of the logo's picture he runs in, and how large he is drawn before the frames are made small.
const VIEW = [965, 516, 1120, 840], S = 0.6, W = Math.round(VIEW[2] * S), H = Math.round(VIEW[3] * S), OUT = 256, NET = 12;
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const step = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** The same bending as LAYER_V in lib/hero-pack.ts. */
function bend(id, P, Q, t) {
  const b = body("horse", t), f = flex("horse", t), turn = (b.rock * Math.PI) / 180;
  const bone = (p, q, i, x, y) => {
    const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], ex = q[i + 1][0] - q[i][0], ey = q[i + 1][1] - q[i][1], L = dx * dx + dy * dy;
    const s = ((x - p[i][0]) * dx + (y - p[i][1]) * dy) / L, n = ((y - p[i][1]) * dx - (x - p[i][0]) * dy) / Math.sqrt(L), e = Math.max(Math.hypot(ex, ey), 1);
    return [q[i][0] + s * ex - (n * ey) / e, q[i][1] + s * ey + (n * ex) / e];
  };
  const away = (p, i, x, y) => { const dx = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], s = Math.min(1, Math.max(0, ((x - p[i][0]) * dx + (y - p[i][1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[i][0] - dx * s, y - p[i][1] - dy * s); };
  return (x, y) => {
    let [vx, vy] = [x, y];
    hold(id, x, y).forEach((w, k) => {
      if (w < 0.001 || !P[k]) return;
      const [d0, d1, d2] = [0, 1, 2].map((i) => away(P[k], i, x, y)), [a0, a1, a2] = [0, 1, 2].map((i) => bone(P[k], Q[k], i, x, y));
      const to = mix(mix(a0, a1, step(-24, 24, d0 - Math.min(d1, d2))), a2, step(-18, 18, Math.min(d0, d1) - d2));
      vx += w * (to[0] - x); vy += w * (to[1] - y);
    });
    // Mane and tail wave once in a stride, so that the last frame leads into the first.
    const [mx, my, late] = flow(id, x, y), wave = Math.sin(t * BEAT - late) + 0.35 * Math.sin(2 * t * BEAT - late * 1.7 + 1);
    vx += mx * wave; vy += my * wave;
    const ride = step(780, 630, y) * step(1880, 1755, x);
    vx += f.ride[0] * ride; vy += f.ride[1] * ride;
    const g = (f.nod[2] * step(-70, 95, x - f.nod[0]) * step(150, 30, y - f.nod[1]) * Math.PI) / 180, hx = vx - f.nod[0], hy = vy - f.nod[1];
    vx = f.nod[0] + hx * Math.cos(g) - hy * Math.sin(g); vy = f.nod[1] + hx * Math.sin(g) + hy * Math.cos(g);
    const s = Math.min(1.35, Math.max(-1.35, (x - f.arch[0]) / f.arch[1]));
    vy += f.arch[2] * (s * s - 0.35); vx -= s * Math.abs(f.arch[2]) * 0.35;
    const rx = vx - b.mid[0], ry = vy - b.mid[1];
    return [b.mid[0] + rx * Math.cos(turn) - ry * Math.sin(turn), b.mid[1] + rx * Math.sin(turn) + ry * Math.cos(turn) - b.up];
  };
}

async function frame(t) {
  const px = new Float32Array(W * H * 4);
  const texel = (p, x, y) => {
    const out = [0, 0, 0, 0], u = x - p.at[0] - 0.5, v = y - p.at[1] - 0.5, i = Math.floor(u), j = Math.floor(v);
    for (const [a, b, k] of [[0, 0, (1 - u + i) * (1 - v + j)], [1, 0, (u - i) * (1 - v + j)], [0, 1, (1 - u + i) * (v - j)], [1, 1, (u - i) * (v - j)]]) {
      if (i + a < 0 || j + b < 0 || i + a >= p.at[2] || j + b >= p.at[3]) continue;
      const q = ((j + b + p.sheet[1]) * info.width + i + a + p.sheet[0]) * 4, al = (art[q + 3] / 255) * k;
      for (let c = 0; c < 3; c++) out[c] += art[q + c] * al;
      out[3] += al;
    }
    return out;
  };
  const triangle = (p, a, b, c, dim) => {
    const D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(D) < 1e-6) return;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5 - a[0], Y = y + 0.5 - a[1], u = (X * (c[1] - a[1]) - (c[0] - a[0]) * Y) / D, v = ((b[0] - a[0]) * Y - X * (b[1] - a[1])) / D;
      // Each edge belongs to one side only, so that no seam shows.
      if (u < 0 || v < 0 || u + v >= 1) continue;
      const s = texel(p, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]), a[3] + u * (b[3] - a[3]) + v * (c[3] - a[3])), o = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) px[o + k] = s[k] * (1 - dim) + px[o + k] * (1 - s[3]);
      px[o + 3] = s[3] + px[o + 3] * (1 - s[3]);
    }
  };
  for (const part of PARTS) {
    const far = part[0] === "~", id = far ? part.slice(1) : part, p = pieces[id], pose = gait(id, t, far), to = bend(id, restOf(id), pose.q, t);
    const nx = Math.ceil((p.at[2] + 8) / NET), ny = Math.ceil((p.at[3] + 8) / NET), knots = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = p.at[0] - 4 + (i * (p.at[2] + 8)) / nx, y = p.at[1] - 4 + (j * (p.at[3] + 8)) / ny, [vx, vy] = to(x, y); knots.push([(vx - VIEW[0]) * S, (vy - VIEW[1]) * S, x, y]); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; triangle(p, knots[k], knots[k + 1], knots[k + nx + 1], pose.dim); triangle(p, knots[k + 1], knots[k + nx + 2], knots[k + nx + 1], pose.dim); }
  }
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { const a = px[i * 4 + 3]; for (let c = 0; c < 3; c++) out[i * 4 + c] = a ? Math.min(255, px[i * 4 + c] / a) : 0; out[i * 4 + 3] = Math.round(a * 255); }
  return sharp(out, { raw: { width: W, height: H, channels: 4 } }).resize(OUT).sharpen({ sigma: 0.6 }).png().toBuffer({ resolveWithObject: true });
}

const all = [];
for (let i = 0; i < FRAMES; i++) all.push(await frame((i / FRAMES) * STRIDE));
const h = all[0].info.height, clear = { r: 0, g: 0, b: 0, alpha: 0 };
// The soft shadow is part of the picture, so the browser has no filter to work out while he runs.
const shaded = await Promise.all(all.map(async ({ data }) => {
  const alpha = await sharp(data).extractChannel(3).blur(1.4).linear(0.45, 0).raw().toBuffer();
  const under = Buffer.alloc(OUT * h * 4);
  for (let y = 2; y < h; y++) for (let x = 0; x < OUT; x++) under.set([30, 17, 70, alpha[(y - 2) * OUT + x]], (y * OUT + x) * 4);
  return sharp(under, { raw: { width: OUT, height: h, channels: 4 } }).composite([{ input: data }]).png().toBuffer();
}));
const done = await sharp({ create: { width: OUT * COLS, height: (h * FRAMES) / COLS, channels: 4, background: clear } })
  .composite(shaded.map((input, i) => ({ input, left: (i % COLS) * OUT, top: Math.floor(i / COLS) * h })))
  .webp({ quality: 66, alphaQuality: 70, smartSubsample: true, effort: 6 })
  .toFile("public/hero/little-stallion-run.webp");
console.log(`${FRAMES} pictures of ${OUT} x ${h}, ${Math.round(done.size / 1024)} KB`);

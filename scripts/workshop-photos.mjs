// Maya's photos (24 December 2026): Kacche Raaste for the Workshops page, Paw Memories for the NGO page.
// Run: node scripts/workshop-photos.mjs "<folder with the photos>"
import { mkdirSync } from "node:fs";
import sharp from "sharp";
const from = process.argv[2], at = (n) => `${from}/WhatsApp Image 2026-12-24 at ${n}.jpeg`;
// name, photo, crop as parts of its width and height: left, top, width, height
const list = [
  ["parrots", "00.17.06", 0, 0.24, 1, 0.703],
  ["lizard", "00.17.12", 0, 0.12, 1, 0.703],
  ["macaw", "00.17.13", 0, 0.28, 1, 0.703],
  ["feeding", "00.17.04", 0, 0.297, 1, 0.703],
  ["cat", "00.17.10", 0, 0.22, 1, 0.703],
  ["monitor", "00.17.05", 0, 0.2, 1, 0.703],
  ["cat-bench", "00.17.08", 0, 0.25, 1, 0.703],
  ["turtle", "00.17.16", 0, 0.05, 1, 0.9375],
  ["goats", "00.17.15", 0, 0.0625, 1, 0.9375],
  ["rabbit", "00.17.14", 0, 0.297, 1, 0.703],
  ["perch", "00.17.13 (1)", 0, 0.24, 1, 0.703],
  ["pond", "00.17.17", 0, 0.0625, 1, 0.9375],
  ["fish", "00.22.19 (1)", 0, 0, 1, 0.9375],
  ["enclosure", "00.22.22 (1)", 0, 0.0625, 1, 0.9375],
  ["iguana", "00.17.17 (1)", 0, 0.0625, 1, 0.9375],
  ["snake-circle", "00.22.20", 0, 0.0625, 1, 0.9375],
  ["hall", "00.22.22", 0, 0.1, 1, 0.83],
  ["school-group", "00.17.18", 0.05, 0, 0.9, 1],
  ["park-group", "00.22.19", 0.08, 0, 0.73, 1],
  ["snake", "00.22.20 (1)", 0, 0.08, 1, 0.83],
  ["paw-sign", "00.22.24", 0, 0, 1, 1],
  ["paw-entrance", "00.22.25 (1)", 0, 0, 1, 1],
  ["paw-van", "00.22.25", 0, 0, 1, 1],
  ["paw-hall", "00.22.24 (2)", 0, 0, 1, 1],
];
mkdirSync("public/workshops", { recursive: true });
for (const [name, file, l, t, w, h] of list) {
  const m = await sharp(at(file)).metadata();
  const box = { left: Math.round(l * m.width), top: Math.round(t * m.height), width: Math.round(w * m.width), height: Math.min(m.height - Math.round(t * m.height), Math.round(h * m.height)) };
  const o = await sharp(at(file)).extract(box).resize({ width: 1000, withoutEnlargement: true }).webp({ quality: 76 }).toFile(`public/workshops/${name}.webp`);
  console.log(name, o.width, o.height, Math.round(o.size / 1024) + " KB");
}

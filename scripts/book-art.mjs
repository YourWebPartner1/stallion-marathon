// Pictures for the Book Now pages, taken from the logo artwork already cut out for the home hero
// (scripts/hero-pack.mjs): the runner, the eagle and the tortoise on their own.
//   node scripts/book-art.mjs  → public/book/*.webp
import { readFileSync } from "node:fs";
import sharp from "sharp";
const { pieces } = JSON.parse(readFileSync("lib/hero-pack.json", "utf8"));
const sheet = await sharp("public/hero/pack-layers.webp").png().toBuffer();
for (const [name, ids] of Object.entries({ runner: ["ladyFar", "lady", "ladyLeg"], eagle: ["eagle"], tortoise: ["turtle"] })) {
  const at = ids.map((id) => pieces[id].at), x = Math.min(...at.map((a) => a[0])), y = Math.min(...at.map((a) => a[1]));
  const width = Math.max(...at.map((a) => a[0] + a[2])) - x, height = Math.max(...at.map((a) => a[1] + a[3])) - y;
  const parts = await Promise.all(ids.map(async (id) => {
    const p = pieces[id];
    return { input: await sharp(sheet).extract({ left: p.sheet[0], top: p.sheet[1], width: p.at[2], height: p.at[3] }).toBuffer(), left: p.at[0] - x, top: p.at[1] - y };
  }));
  const info = await sharp({ create: { width, height, channels: 4, background: "#0000" } }).composite(parts).webp({ quality: 86 }).toFile(`public/book/${name}.webp`);
  console.log(name, info.width, info.height, info.size);
}

/**
 * Share images for each page (Maya's change brief, 30 November 2026: "share
 * images for WhatsApp, Instagram and LinkedIn previews"). Each page gets its own
 * 1200 x 630 picture in the brand colours, drawn as HTML and captured by headless
 * Chrome or Edge, saved as app/<page>/opengraph-image.png with its alt text.
 * Next.js serves these automatically as the page's share image.
 *
 *   node scripts/share-images.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const ROOT = resolve(import.meta.dirname, "..");
const asset = (p) => pathToFileURL(join(ROOT, p)).href;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const BROWSERS = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const browser = BROWSERS.find((b) => existsSync(b));
if (!browser) throw new Error("Needs Chrome or Edge to draw the share images.");

const PAGES = [
  { dir: "", kicker: "Hyderabad · Chapter I · 2027", title: "The first Marathon led by a Stallion.", line: "Virtual Run 1–7 February · Race Day 14 March 2027" },
  { dir: "schools", kicker: "For schools & colleges", title: "Bring Stallion to your campus.", line: "Animal care and wildlife workshops · Students run too" },
  { dir: "volunteer", kicker: "Volunteers", title: "Volunteer with us.", line: "The crew that keeps the race running" },
  { dir: "virtual-run", kicker: "Virtual Run", title: "Run from anywhere in India.", line: "1–7 February 2027 · 5 to 50 km · from ₹599" },
  { dir: "official-run", kicker: "Race Day", title: "Run behind a Stallion.", line: "Sunday 14 March 2027 · Gachibowli Stadium, Hyderabad" },
  { dir: "workshops", kicker: "Workshops", title: "Learn before you run.", line: "Heal after you finish · in Hyderabad" },
  { dir: "about", kicker: "About us", title: "Every race has a leader. Ours has a mane.", line: "What the Stallion Marathon is, and the causes it supports" },
  { dir: "categories", kicker: "Categories", title: "Choose your package.", line: "Virtual Run 1–7 February · Race Day 14 March 2027" },
  { dir: "prizes", kicker: "Race Day prizes · 14 March 2027", title: "Prizes worth up to ₹20,00,000.", line: "First, second and third in every distance · Men and women" },
  { dir: "ngos", kicker: "Participating NGOs", title: "Your entry carries them.", line: "A portion of our profits goes to animal care and NGO partners" },
  { dir: "faq", kicker: "Questions", title: "Everything about Stallion.", line: "Bookings, the virtual run, race day and refunds" },
  { dir: "contact", kicker: "Contact", title: "Talk to the team.", line: "+91 98666 31658 · support@stallionmarathon.com" },
];

const html = (p) => `<!doctype html><html><head><meta charset="utf-8"><style>
  @font-face { font-family: Caps; src: url("${asset("assets/og/caps.ttf")}"); }
  @font-face { font-family: Label; src: url("${asset("assets/og/label.ttf")}"); }
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body { background: linear-gradient(160deg, #ab71e3 0%, #6439bd 45%, #3b1f8e 100%); color: #f8f3fe; font-family: "Segoe UI", Arial, sans-serif; position: relative; }
  .frame { position: absolute; inset: 22px; border: 2px solid rgba(242,183,5,0.55); }
  .text { position: absolute; left: 70px; top: 70px; width: 640px; display: flex; flex-direction: column; gap: 22px; }
  .crest { width: 300px; height: auto; }
  .kicker { font-family: Label, monospace; font-size: 20px; letter-spacing: 6px; text-transform: uppercase; color: #f2b705; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-weight: 400; font-size: 70px; line-height: 1.02; letter-spacing: -1px; }
  .line { font-size: 26px; line-height: 1.35; color: rgba(248,243,254,0.92); }
  .foot { position: absolute; left: 70px; bottom: 58px; display: flex; gap: 18px; align-items: center; }
  .brand { font-family: Caps, Georgia, serif; font-size: 34px; letter-spacing: 2px; }
  .url { font-size: 22px; color: #c6f432; font-weight: 700; letter-spacing: 1px; }
  .art { position: absolute; right: 36px; bottom: 36px; width: 470px; height: auto; }
</style></head><body>
  <div class="frame"></div>
  <img class="art" src="${asset("public/hero/stallion-chapter-one.webp")}" alt="">
  <div class="text">
    <img class="crest" src="${asset("public/brand/stallion-logo.png")}" alt="">
    <p class="kicker">${esc(p.kicker)}</p>
    <h1>${esc(p.title)}</h1>
    <p class="line">${esc(p.line)}</p>
  </div>
  <div class="foot"><span class="brand">STALLION MARATHON</span><span class="url">stallionmarathon.com</span></div>
</body></html>`;

const work = join(tmpdir(), "stallion-share");
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
for (const p of PAGES) {
  const page = join(work, `${p.dir || "home"}.html`);
  writeFileSync(page, html(p));
  const outDir = join(ROOT, "app", p.dir);
  if (!existsSync(outDir)) throw new Error(`No page folder app/${p.dir}`);
  execFileSync(browser, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--allow-file-access-from-files",
    "--force-device-scale-factor=1",
    "--window-size=1200,630",
    "--virtual-time-budget=3000",
    `--screenshot=${join(outDir, "opengraph-image.png")}`,
    pathToFileURL(page).href,
  ]);
  // Palette PNG keeps each picture under 300 KB, which WhatsApp needs for a preview.
  const png = join(outDir, "opengraph-image.png");
  writeFileSync(png, await sharp(png).png({ palette: true, quality: 85, compressionLevel: 9 }).toBuffer());
  writeFileSync(join(outDir, "opengraph-image.alt.txt"), `Stallion Marathon: ${p.title} ${p.line}`);
  console.log(`${p.dir} done`);
}

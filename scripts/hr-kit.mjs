/**
 * Builds the HR kit for the Sector Challenges (item #39) from the same wording
 * as the site (lib/content.ts), printed to PDF by headless Chrome or Edge:
 *
 *   public/challenges/stallion-hr-pitch.pdf     one page for HR leads and management
 *   public/challenges/stallion-hr-poster.pdf    A4 poster for office notice boards
 *   public/challenges/stallion-hr-email.txt     an email HR can send to all staff
 *
 *   node scripts/hr-kit.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { challengeCutoff, challengePrizes, challenges, headcountBands, priceNote, site, studPackages, tiers } from "../lib/content.ts";

const ROOT = resolve(import.meta.dirname, "..");
const URL_BOOK = "stallionmarathon.com/book";
const URL_REG = "stallionmarathon.com/volunteers#register-organisation";
const asset = (p) => pathToFileURL(join(ROOT, "public", p)).href;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;
const virtualFrom = Math.min(...tiers.map((t) => t.price));
const raceFrom = Math.min(...studPackages.map((p) => p.price));

const BROWSERS = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];
const browser = BROWSERS.find((b) => existsSync(b));
if (!browser) throw new Error("Needs Chrome or Edge to print the PDFs.");

const style = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; color: #1e1146; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 210mm; height: 297mm; padding: 16mm; position: relative; overflow: hidden; background: #f8f3fe; }
  h1, h2, h3, .serif { font-family: Georgia, "Times New Roman", serif; font-weight: 400; margin: 0; }
  h1 { font-size: 28pt; line-height: 1.04; color: #3b1f8e; }
  h2 { font-size: 14pt; color: #3b1f8e; margin: 4.5mm 0 2mm; padding-bottom: 1.5mm; border-bottom: 0.4mm solid #3b1f8e; }
  h3 { font-size: 12pt; margin: 0 0 1mm; }
  p, li { font-size: 10pt; line-height: 1.45; margin: 0; }
  .label { font-size: 8pt; letter-spacing: 2.5pt; text-transform: uppercase; color: #8a6500; }
  .band { background: #3b1f8e; color: #f8f3fe; margin: -16mm -16mm 0; padding: 10mm 16mm 8mm; }
  .band h1 { color: #f8f3fe; }
  .grid { display: grid; gap: 3mm; }
  .card { background: #fff; border: 0.3mm solid #dccdf3; padding: 2.5mm 4mm; }
  .num { display: inline-grid; place-items: center; width: 7mm; height: 7mm; border-radius: 50%; background: #f2b705; color: #1e1146; font-size: 9.5pt; margin-right: 2mm; }
  .lime { background: #c6f432; color: #1e1146; padding: 5mm 6mm; }
  .foot { position: absolute; left: 16mm; right: 16mm; bottom: 10mm; display: flex; justify-content: space-between; font-size: 8pt; color: #6b5a99; border-top: 0.3mm solid #dccdf3; padding-top: 3mm; }
`;
const foot = `<div class="foot"><span>${esc(site.legalName)} · ${esc(site.email)} · WhatsApp ${esc(site.whatsappDisplay)}</span><span>stallionmarathon.com</span></div>`;

const steps = [
  ["Register your organisation", `The HR lead fills a 2-minute form at ${URL_REG}.`],
  ["Tell your colleagues", "Share the poster and the email in this kit."],
  ["Colleagues book", `On ${URL_BOOK}, typing your organisation's name in "Organisation or team". BookMyShow bookers send their booking ID and organisation on WhatsApp to ${site.whatsappDisplay}.`],
  ["We count", `Bookings count until ${challengeCutoff}. Ask us for your organisation's count at any time.`],
  ["Winners on race day", "Announced on stage at Gachibowli Stadium on 14 March 2027."],
];

const pitch = `<!doctype html><html><head><meta charset="utf-8"><style>${style}</style></head><body>
  <section class="page">
    <div class="band">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <p class="label" style="color:#f2b705">Stallion Marathon · Sector Challenges</p>
        <img src="${asset("brand/sm-crest-gold.png")}" style="height:22mm" alt="">
      </div>
      <h1 style="margin-top:4mm">Bring your organisation to the start line.</h1>
      <p style="font-size:12pt;margin-top:4mm;max-width:160mm;color:#f8f3fe">A wellness day your team will actually show up for, and a chance to win for your organisation and for you.</p>
    </div>

    <h2>The four challenges</h2>
    <div class="grid" style="grid-template-columns:1fr 1fr">
      ${challenges.map((c) => `<div class="card"><h3>${esc(c.name)}</h3><p>${esc(c.who)}</p><p style="color:#6b5a99">${esc(c.picked)}</p></div>`).join("")}
    </div>
    <p style="margin-top:2mm;color:#6b5a99">Headcount categories: ${headcountBands.map(esc).join(" · ")} people.</p>

    <h2>What you can win</h2>
    <div class="grid" style="grid-template-columns:1fr 1fr">
      ${challengePrizes.map((p) => `<div class="card"><h3>${esc(p.title)}</h3><p>${esc(p.body)}</p></div>`).join("")}
    </div>

    <h2>How it works</h2>
    <div class="grid" style="gap:1.6mm">
      ${steps.map(([t, b], i) => `<p><span class="num">${i + 1}</span><b>${esc(t)}.</b> ${esc(b)}</p>`).join("")}
    </div>

    <div class="lime" style="margin-top:4mm;padding:4mm 5mm">
      <p style="font-size:11pt"><b>Two ways to run:</b> the Virtual Run, anywhere in India, 19 to 26 January 2027, from ${rupees(virtualFrom)}; or Race Day at Gachibowli Stadium on 14 March 2027, from ${rupees(raceFrom)}.${priceNote ? ` ${esc(priceNote)}` : ""}</p>
    </div>
    ${foot}
  </section>
</body></html>`;

const poster = `<!doctype html><html><head><meta charset="utf-8"><style>${style}</style></head><body>
  <section class="page" style="background:#3b1f8e;color:#f8f3fe">
    <div style="display:flex;justify-content:space-between;align-items:flex-start">
      <p class="label" style="color:#f2b705">Stallion Marathon · Chapter I</p>
      <img src="${asset("brand/sm-crest-gold.png")}" style="height:28mm" alt="">
    </div>
    <h1 style="color:#f8f3fe;font-size:50pt;margin-top:12mm">We&rsquo;re running.<br>Are you in?</h1>
    <p class="serif" style="font-size:22pt;color:#f2b705;margin-top:6mm">Our organisation is in the Sector Challenge.</p>
    <p style="font-size:14pt;line-height:1.5;margin-top:10mm;max-width:160mm">Every booking from our team counts. The organisation with the most runners wins a trophy and special-edition medals.</p>
    <div style="margin-top:12mm;display:grid;grid-template-columns:1fr 1fr;gap:5mm">
      <div style="border:0.4mm solid #f2b705;padding:6mm">
        <p class="label" style="color:#f2b705">Virtual Run</p>
        <p class="serif" style="font-size:20pt;margin-top:2mm">19 to 26 January 2027</p>
        <p style="font-size:12pt;margin-top:2mm">Anywhere in India · from ${rupees(virtualFrom)}</p>
      </div>
      <div style="border:0.4mm solid #f2b705;padding:6mm">
        <p class="label" style="color:#f2b705">Race Day</p>
        <p class="serif" style="font-size:20pt;margin-top:2mm">Sunday 14 March 2027</p>
        <p style="font-size:12pt;margin-top:2mm">Gachibowli Stadium · from ${rupees(raceFrom)}</p>
      </div>
    </div>
    <div class="lime" style="margin-top:12mm">
      <p class="serif" style="font-size:20pt">Book at ${URL_BOOK}</p>
      <p style="font-size:13pt;margin-top:2mm">Type our organisation&rsquo;s name in &ldquo;Organisation or team&rdquo; so your booking counts. Bookings count until ${esc(challengeCutoff)}.</p>
    </div>
    <p class="serif" style="font-size:18pt;color:#f2b705;margin-top:12mm;font-style:italic">How&rsquo;s your horsepower?</p>
    <div class="foot" style="color:#f8f3fe;border-top-color:rgba(248,243,254,0.3)"><span>${esc(site.legalName)} · WhatsApp ${esc(site.whatsappDisplay)}</span><span>stallionmarathon.com</span></div>
  </section>
</body></html>`;

const email = `Subject: Join our team at Stallion Marathon 2027

Hi everyone,

Our organisation is taking part in the Stallion Marathon Sector Challenge, and every booking from our team counts towards the win.

Two ways to run:
- Virtual Run: any day from 19 to 26 January 2027, anywhere in India, from ${rupees(virtualFrom)}.
- Race Day: Sunday 14 March 2027 at Gachibowli Stadium, Hyderabad, from ${rupees(raceFrom)}.
${priceNote ? `${priceNote}\n` : ""}
How to make your booking count:
1. Book at https://${URL_BOOK}
2. Type "[YOUR ORGANISATION NAME]" in "Organisation or team".
3. Booked on BookMyShow instead? Send your booking ID and our organisation's name on WhatsApp to ${site.whatsappDisplay}.

Bookings count until ${challengeCutoff}. Winners are announced on stage on race day, 14 March 2027.

See you at the start line,
[YOUR NAME]
[YOUR ROLE]
`;

const OUT = join(ROOT, "public", "challenges");
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "stallion-hr-email.txt"), email);
console.log("stallion-hr-email done");
const work = join(tmpdir(), `stallion-hr-${process.pid}`);
mkdirSync(work, { recursive: true });
for (const [name, html] of [
  ["stallion-hr-pitch", pitch],
  ["stallion-hr-poster", poster],
]) {
  const src = join(work, `${name}.html`);
  writeFileSync(src, html);
  execFileSync(browser, [
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    "--allow-file-access-from-files",
    `--user-data-dir=${join(work, "profile")}`,
    `--print-to-pdf=${join(OUT, `${name}.pdf`)}`,
    pathToFileURL(src).href,
  ], { stdio: "ignore", timeout: 60000 });
  console.log(name, "done");
}
rmSync(work, { recursive: true, force: true });

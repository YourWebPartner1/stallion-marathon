import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { site } from "@/lib/content";
import { priceOf } from "@/lib/packages";
import type { RunResult } from "@/lib/store";

const VIOLET = rgb(0x3b / 255, 0x1f / 255, 0x8e / 255);
const NAVY = rgb(0x1e / 255, 0x11 / 255, 0x46 / 255);
const GOLD = rgb(0xf2 / 255, 0xb7 / 255, 0x05 / 255);
const IVORY = rgb(0xf8 / 255, 0xf3 / 255, 0xfe / 255);
const MUTED = rgb(0x6b / 255, 0x5a / 255, 0x99 / 255);
const clean = (s: string) => s.replace(/[–—]/g, "-").replace(/[^\x20-\x7e\xa0-\xff]/g, "");

/** The finisher's certificate for an approved Virtual Run result (A4 landscape). */
export async function certificatePdf(r: RunResult): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Stallion Marathon certificate: ${r.runner}`);
  doc.setAuthor(site.legalName);
  const page = doc.addPage([841.89, 595.28]);
  const { width, height } = page.getSize();
  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const centre = (s: string, y: number, size: number, font = serif, color = NAVY) => {
    const t = clean(s);
    page.drawText(t, { x: (width - font.widthOfTextAtSize(t, size)) / 2, y, size, font, color });
  };

  page.drawRectangle({ x: 0, y: 0, width, height, color: IVORY });
  page.drawRectangle({ x: 22, y: 22, width: width - 44, height: height - 44, borderColor: VIOLET, borderWidth: 3 });
  page.drawRectangle({ x: 32, y: 32, width: width - 64, height: height - 64, borderColor: GOLD, borderWidth: 1 });

  const crest = await readFile(join(process.cwd(), "lib/assets/stallion-logo.png")).catch(() => null);
  if (crest) {
    const img = await doc.embedPng(crest);
    const h = 80;
    const w = (img.width / img.height) * h;
    page.drawImage(img, { x: (width - w) / 2, y: height - 136, width: w, height: h });
  }

  const pkg = priceOf(r.pkgId)?.pkg;
  const runName = pkg ? `${pkg.name}, ${pkg.detail}` : r.distance;
  centre("STALLION MARATHON  ·  CHAPTER I", height - 178, 12, sansBold, GOLD);
  centre("Certificate of Finish", height - 228, 44, serifBold, VIOLET);
  centre("This certifies that", height - 268, 15, serifItalic, MUTED);
  let size = 40;
  while (serifBold.widthOfTextAtSize(clean(r.runner), size) > width - 160 && size > 20) size -= 2;
  centre(r.runner, height - 318, size, serifBold, NAVY);
  page.drawLine({ start: { x: width / 2 - 200, y: height - 332 }, end: { x: width / 2 + 200, y: height - 332 }, thickness: 1, color: GOLD });
  centre(`finished the Stallion Virtual Run: ${runName}`, height - 362, 17, serif, NAVY);
  centre(`in ${r.time}`, height - 390, 22, serifBold, VIOLET);
  const ran = new Date(`${r.ranOn}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  centre(`Run on ${ran}  ·  Virtual Run, 1 to 7 February 2027`, height - 420, 12, sans, MUTED);

  centre("How's your horsepower?", 92, 16, serifItalic, VIOLET);
  centre(`${site.legalName}  ·  ${site.url.replace(/^https?:\/\//, "")}  ·  Booking ${r.ref}`, 64, 9, sans, MUTED);
  return doc.save();
}

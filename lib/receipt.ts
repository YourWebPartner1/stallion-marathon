import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { PaidBooking } from "@/lib/booking-email";
import { site, venue } from "@/lib/content";

/** Keeps a long line inside the page width. */
const clip = (s: string, n = 115) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

const VIOLET = rgb(0x3b / 255, 0x1f / 255, 0x8e / 255);
const INK = rgb(0x1e / 255, 0x11 / 255, 0x46 / 255);
const MUTED = rgb(0x6b / 255, 0x5a / 255, 0x99 / 255);
const GOLD = rgb(0xf2 / 255, 0xb7 / 255, 0x05 / 255);
const LIME = rgb(0xc6 / 255, 0xf4 / 255, 0x32 / 255);
const LINE = rgb(0xe4 / 255, 0xdc / 255, 0xf5 / 255);
const WHITE = rgb(1, 1, 1);

/** The standard PDF fonts only cover Latin text: show ₹ as "Rs." and drop characters they cannot draw. */
const clean = (s: string) => s.replace(/₹/g, "Rs. ").replace(/[–—]/g, "-").replace(/[^\x20-\x7e\xa0-\xff]/g, "");
const money = (n: number) => `Rs. ${n.toLocaleString("en-IN")}`;

let crest: Uint8Array | null | undefined;
async function loadCrest() {
  if (crest === undefined) crest = await readFile(join(process.cwd(), "lib/assets/stallion-logo.png")).catch(() => null);
  return crest;
}

/** Wraps text to a width, for long lines such as addresses. */
function wrap(text: string, font: PDFFont, size: number, width: number) {
  const words = clean(text).split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** The runner's payment receipt as a one-page A4 PDF. */
export async function receiptPdf(b: PaidBooking): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Stallion Marathon receipt ${b.ref}`);
  doc.setAuthor(site.legalName);
  doc.setSubject(`Payment receipt for ${b.pkg.name}`);
  const page: PDFPage = doc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const M = 48;
  const text = (s: string, x: number, y: number, size = 10, font = regular, color = INK) => page.drawText(clean(s), { x, y, size, font, color });
  const right = (s: string, xRight: number, y: number, size = 10, font = regular, color = INK) =>
    text(s, xRight - font.widthOfTextAtSize(clean(s), size), y, size, font, color);

  // Header band
  page.drawRectangle({ x: 0, y: height - 120, width, height: 120, color: VIOLET });
  const png = await loadCrest();
  let titleX = M;
  if (png) {
    const img = await doc.embedPng(png);
    const h = 48;
    const w = (img.width / img.height) * h;
    page.drawImage(img, { x: M, y: height - 84, width: w, height: h });
    titleX = M + w + 16;
  }
  text("STALLION MARATHON", titleX, height - 54, 11, bold, GOLD);
  text("Payment receipt", titleX, height - 80, 22, bold, WHITE);
  right(site.legalName, width - M, height - 54, 9, regular, WHITE);
  right(site.url.replace(/^https?:\/\//, ""), width - M, height - 68, 9, regular, WHITE);
  right(site.email ?? "", width - M, height - 82, 9, regular, WHITE);

  // Paid stamp and numbers
  let y = height - 160;
  page.drawRectangle({ x: M, y: y - 10, width: 70, height: 26, color: LIME });
  text("PAID", M + 18, y - 1, 12, bold, INK);
  text(`Booking ${b.ref}`, M + 86, y, 14, bold);
  right(`Paid on ${b.paidAt}`, width - M, y, 10, regular, MUTED);

  // Two columns: billed to, and the event
  y -= 46;
  const col2 = width / 2 + 10;
  text("BILLED TO", M, y, 8, bold, MUTED);
  text("EVENT", col2, y, 8, bold, MUTED);
  y -= 16;
  const left = b.runners?.length
    ? [b.guardian || b.runner, `Booking for ${b.runners.length} runners`, b.email, b.phone].filter(Boolean)
    : [b.guardian ? `${b.guardian} (parent or guardian)` : b.runner, ...(b.guardian ? [`Runner: ${b.runner}`] : []), b.email, b.phone].filter(Boolean);
  const event = b.event
    ? b.event
    : b.pkg.chapter === "virtual"
      ? ["Stallion Marathon, Virtual Run", "1 to 7 February 2027", "Anywhere in India"]
      : ["Stallion Marathon, Chapter I", venue.date, `${venue.name}, Hyderabad`];
  for (let i = 0; i < Math.max(left.length, event.length); i++) {
    if (left[i]) text(left[i], M, y, 10, i === 0 ? bold : regular);
    if (event[i]) text(event[i], col2, y, 10, i === 0 ? bold : regular);
    y -= 15;
  }

  // Line items
  y -= 20;
  page.drawRectangle({ x: M, y: y - 8, width: width - 2 * M, height: 26, color: rgb(0.97, 0.95, 0.99) });
  text("DESCRIPTION", M + 10, y, 8, bold, MUTED);
  right("AMOUNT", width - M - 10, y, 8, bold, MUTED);
  if (b.runners?.length) {
    // A group: one line per runner.
    y -= 26;
    for (const r of b.runners) {
      text(`${r.pkg.name}  ·  ${r.name}`, M + 10, y, 10, bold);
      right(money(r.price), width - M - 10, y, 10);
      y -= 12;
      text([r.pkg.detail, r.bib && `BIB ${r.bib}`, r.tshirt && `T-shirt ${r.tshirt}`, r.shorts && `shorts ${r.shorts}`, r.guardian && `parent: ${r.guardian}`].filter(Boolean).join("  ·  "), M + 10, y, 8, regular, MUTED);
      y -= 17;
      if (r.workshops?.length) {
        y += 5;
        text(clip(`Workshops: ${r.workshops.join(", ")}`), M + 10, y, 8, regular, MUTED);
        y -= 12;
      }
      if (r.addOn) {
        text("Extra workshops", M + 10, y, 9);
        right(money(r.addOn), width - M - 10, y, 9);
        y -= 15;
      }
    }
    y -= 4;
  } else {
    y -= 30;
    text(b.pkg.name, M + 10, y, 11, bold);
    right(money(b.pkg.price), width - M - 10, y, 11);
    y -= 14;
    text(b.pkg.detail, M + 10, y, 9, regular, MUTED);
    y -= 22;
    if (b.extras?.workshops?.length) {
      y += 6;
      text(clip(`Workshops: ${b.extras.workshops.join(", ")}`), M + 10, y, 8, regular, MUTED);
      y -= 16;
    }
    if (b.addOns) {
      text("Extra workshops", M + 10, y, 10);
      right(money(b.addOns), width - M - 10, y, 10);
      y -= 20;
    }
  }
  page.drawLine({ start: { x: M, y: y + 8 }, end: { x: width - M, y: y + 8 }, thickness: 1, color: LINE });
  if (b.coupon) {
    text(`Discount (${b.coupon.code}, ${b.coupon.label})`, M + 10, y - 6, 10);
    right(`- ${money(b.coupon.amount)}`, width - M - 10, y - 6, 10);
    y -= 20;
  }
  text("GST (18%)", M + 10, y - 6, 10);
  right(money(b.gst), width - M - 10, y - 6, 10);
  y -= 30;
  page.drawRectangle({ x: M, y: y - 12, width: width - 2 * M, height: 32, color: VIOLET });
  text("Total paid", M + 10, y, 12, bold, WHITE);
  right(money(b.total), width - M - 10, y, 13, bold, WHITE);

  // Payment details
  y -= 50;
  text("PAYMENT", M, y, 8, bold, MUTED);
  y -= 6;
  const rows: [string, string][] = [
    ["Status", "Paid"],
    ...(b.bib ? ([["BIB number", String(b.bib)]] as [string, string][]) : []),
    ["Method", b.method],
    ["Payment ID", b.paymentId],
    ["Order ID", b.orderId],
    ...(b.bankRef && b.bankRef !== b.paymentId ? ([["Bank reference", b.bankRef]] as [string, string][]) : []),
    ["Processed by", "Cashfree Payments"],
    ...(b.gstin ? ([["Company and GSTIN", b.gstin.slice(0, 70)]] as [string, string][]) : []),
  ];
  for (const [k, v] of rows) {
    y -= 18;
    page.drawLine({ start: { x: M, y: y - 5 }, end: { x: width - M, y: y - 5 }, thickness: 0.5, color: LINE });
    text(k, M, y, 10, regular, MUTED);
    text(v, M + 150, y, 10);
  }

  // Booking details the runner gave
  // (Left out for a group: each runner's line above already carries their details, and the page must stay one page.)
  if (b.details.length && !b.runners?.length) {
    y -= 34;
    text("BOOKING DETAILS", M, y, 8, bold, MUTED);
    y -= 6;
    for (const [k, v] of b.details) {
      const lines = wrap(v, regular, 10, width - 2 * M - 150);
      y -= 18;
      text(k, M, y, 10, regular, MUTED);
      lines.forEach((l, i) => text(l, M + 150, y - i * 13, 10));
      y -= (lines.length - 1) * 13;
    }
  }

  // Footer
  const foot = [
    "This is a payment receipt. For a GST invoice in your company's name, write to us with your company name and GSTIN.",
    `Tickets are non-refundable, as set out in our refund policy at ${site.url.replace(/^https?:\/\//, "")}/refund-policy.`,
    `Questions? ${site.email} · WhatsApp ${site.whatsappDisplay} · calls ${site.phoneDisplay}`,
  ];
  let fy = 70;
  page.drawLine({ start: { x: M, y: fy + 26 }, end: { x: width - M, y: fy + 26 }, thickness: 1, color: LINE });
  for (const f of foot) {
    for (const l of wrap(f, regular, 8.5, width - 2 * M)) {
      text(l, M, fy, 8.5, regular, MUTED);
      fy -= 12;
    }
  }

  return doc.save();
}

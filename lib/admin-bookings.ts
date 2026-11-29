import type { BookingRecord } from "@/lib/store";

/** The admin list's filters, read from the address (?q=&status=&chapter=&pkg=). */
export type BookingFilter = { q: string; status: "" | "paid" | "pay-later"; chapter: "" | "virtual" | "official"; pkg: string };

export function readFilter(params: Record<string, string | string[] | undefined>): BookingFilter {
  const one = (k: string) => String(Array.isArray(params[k]) ? params[k]![0] : (params[k] ?? "")).trim();
  const status = one("status");
  const chapter = one("chapter");
  return {
    q: one("q").slice(0, 100),
    status: status === "paid" || status === "pay-later" ? status : "",
    chapter: chapter === "virtual" || chapter === "official" ? chapter : "",
    pkg: one("pkg").slice(0, 40),
  };
}

export function applyFilter(list: BookingRecord[], f: BookingFilter) {
  const q = f.q.toLowerCase();
  const digits = q.replace(/\D/g, "");
  return list.filter((b) => {
    if (f.status && b.status !== f.status) return false;
    if (f.chapter && b.chapter !== f.chapter) return false;
    if (f.pkg && b.pkgId !== f.pkg) return false;
    if (!q) return true;
    const hay = [b.runner, b.guardian, b.email, b.ref, b.orderId, b.order, b.group, b.city, b.paymentId, b.coupon, b.bib ? `bib ${b.bib}` : ""].filter(Boolean).join(" ").toLowerCase();
    return hay.includes(q) || (digits.length >= 4 && (b.phone ?? "").replace(/\D/g, "").includes(digits));
  });
}

/** Totals for the summary cards. */
export function summarise(list: BookingRecord[]) {
  const paid = list.filter((b) => b.status === "paid");
  const byPkg = new Map<string, { name: string; count: number }>();
  for (const b of paid) byPkg.set(b.pkgId, { name: b.pkgName, count: (byPkg.get(b.pkgId)?.count ?? 0) + 1 });
  return {
    paid: paid.length,
    payLater: list.length - paid.length,
    revenue: paid.reduce((s, b) => s + b.total, 0),
    discounts: paid.reduce((s, b) => s + (b.discount ?? 0), 0),
    gst: paid.reduce((s, b) => s + b.gst, 0),
    virtual: paid.filter((b) => b.chapter === "virtual").length,
    official: paid.filter((b) => b.chapter === "official").length,
    byPkg: [...byPkg.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.count - a.count),
  };
}

export const istDate = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });

const COLUMNS: [string, (b: BookingRecord) => string | number | undefined][] = [
  ["Date (IST)", (b) => istDate(b.at)],
  ["Status", (b) => (b.status === "paid" ? "Paid" : "WhatsApp request")],
  ["Booking", (b) => b.ref],
  ["Bib no.", (b) => b.bib],
  ["Order ID", (b) => (b.status === "paid" ? (b.order ?? b.orderId) : "")],
  ["Group", (b) => b.group],
  ["Chapter", (b) => (b.chapter === "virtual" ? "Virtual Run" : "Race Day")],
  ["Package", (b) => b.pkgName],
  ["Price", (b) => b.price],
  ["Coupon", (b) => b.coupon],
  ["Discount", (b) => b.discount],
  ["GST", (b) => b.gst],
  ["Total", (b) => b.total],
  ["Runner", (b) => b.runner],
  ["Parent or guardian", (b) => b.guardian],
  ["Phone", (b) => b.phone],
  ["Email", (b) => b.email],
  ["Date of birth, gender", (b) => b.born],
  ["City", (b) => b.city],
  ["T-shirt", (b) => b.tshirt],
  ["Race distance", (b) => b.distance],
  ["Shorts", (b) => b.shorts],
  ["Workshops", (b) => b.workshops?.join("; ")],
  ["Workshop add-on", (b) => (b.addOn ? "Yes" : "")],
  ["Pick-up and drop", (b) => b.pickup],
  ["Health check", (b) => b.health],
  ["Company and GSTIN", (b) => b.gstin],
  ["Delivery address", (b) => b.address],
  ["Emergency contact", (b) => b.emergency],
  ["Organisation and notes", (b) => b.extra],
  ["Payment method", (b) => b.method],
  ["Payment ID", (b) => b.paymentId],
  ["Bank reference", (b) => b.bankRef],
];

/**
 * The bookings as CSV that Excel opens correctly (UTF-8 mark, quoted cells).
 * Cells that start like a formula are prefixed so Excel shows them as text.
 */
export function toCsv(list: BookingRecord[]) {
  const cell = (v: string | number | undefined) => {
    let s = v === undefined || v === null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [COLUMNS.map(([h]) => cell(h)).join(","), ...list.map((b) => COLUMNS.map(([, f]) => cell(f(b))).join(","))];
  return `﻿${rows.join("\r\n")}\r\n`;
}

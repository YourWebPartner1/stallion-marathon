import { nameWithKm, priceOf } from "@/lib/packages";
import type { BookingRecord } from "@/lib/store";

/** The admin list's filters, read from the address (?q=&status=&chapter=&pkg=). */
export type BookingFilter = { q: string; status: "" | "paid" | "pay-later" | "refunded"; chapter: "" | "virtual" | "official"; pkg: string; delivery: "" | "todo" | "packed" | "shipped" | "delivered" };

export function readFilter(params: Record<string, string | string[] | undefined>): BookingFilter {
  const one = (k: string) => String(Array.isArray(params[k]) ? params[k]![0] : (params[k] ?? "")).trim();
  const status = one("status");
  const chapter = one("chapter");
  return {
    q: one("q").slice(0, 100),
    status: status === "paid" || status === "pay-later" || status === "refunded" ? status : "",
    chapter: chapter === "virtual" || chapter === "official" ? chapter : "",
    pkg: one("pkg").slice(0, 40),
    delivery: (["todo", "packed", "shipped", "delivered"] as const).find((d) => d === one("delivery")) ?? "",
  };
}

export function applyFilter(list: BookingRecord[], f: BookingFilter) {
  const q = f.q.toLowerCase();
  const digits = q.replace(/\D/g, "");
  return list.filter((b) => {
    if (f.status && b.status !== f.status) return false;
    if (f.chapter && b.chapter !== f.chapter) return false;
    if (f.pkg && b.pkgId !== f.pkg) return false;
    if (f.delivery) {
      if (b.status !== "paid" || !priceOf(b.pkgId)?.pkg.address) return false;
      if (f.delivery === "todo" ? b.delivery && b.delivery.status !== "packed" : b.delivery?.status !== f.delivery) return false;
    }
    if (!q) return true;
    const hay = [b.runner, b.guardian, b.email, b.ref, b.orderId, b.order, b.group, b.city, b.paymentId, b.coupon, b.bib ? `bib ${b.bib}` : ""].filter(Boolean).join(" ").toLowerCase();
    return hay.includes(q) || (digits.length >= 4 && (b.phone ?? "").replace(/\D/g, "").includes(digits));
  });
}

/** Kit delivery as the team reads it; empty when the package ships nothing. */
export function deliveryLabel(b: BookingRecord) {
  if (b.status !== "paid" || !priceOf(b.pkgId)?.pkg.address) return "";
  const d = b.delivery;
  if (!d) return "To send";
  const when = new Date(d.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return d.status === "packed" ? `Packed (${when})` : d.status === "shipped" ? `Shipped ${when}` : `Delivered ${when}`;
}

/** A booking's status as the team reads it. */
export function statusLabel(b: BookingRecord) {
  if (b.status === "refunded") return "Refunded";
  if (b.status === "pay-later") return "WhatsApp request";
  return b.refunded ? "Paid (part refunded)" : "Paid";
}

/**
 * Paid rows that look like the same runner paying twice: same phone and same
 * package, from different orders, within 24 hours. Returns their row ids.
 */
export function possibleDoubles(list: BookingRecord[]) {
  const paid = list.filter((b) => b.status === "paid");
  const out = new Set<string>();
  const key = (b: BookingRecord) => `${(b.phone ?? "").replace(/\D/g, "").slice(-10)}|${b.pkgId}`;
  const groups = new Map<string, BookingRecord[]>();
  for (const b of paid) {
    if (!(b.phone ?? "").replace(/\D/g, "")) continue;
    groups.set(key(b), [...(groups.get(key(b)) ?? []), b]);
  }
  for (const rows of groups.values()) {
    for (let i = 0; i < rows.length; i++)
      for (let j = i + 1; j < rows.length; j++) {
        const a = rows[i], c = rows[j];
        const sameOrder = (a.order ?? a.orderId.split("#")[0]) === (c.order ?? c.orderId.split("#")[0]);
        if (!sameOrder && Math.abs(Date.parse(a.at) - Date.parse(c.at)) <= 86_400_000) {
          out.add(a.orderId);
          out.add(c.orderId);
        }
      }
  }
  return out;
}

/** A booking's package with its kilometres: "Trot · 5 km", or "Mustang · 21 km" once the runner has picked a distance. */
export function packageLabel(b: BookingRecord) {
  const pkg = priceOf(b.pkgId)?.pkg;
  const name = pkg?.chapter === "virtual" ? nameWithKm(pkg) : b.pkgName;
  return b.distance && !/\d+ km/.test(name) ? `${name} · ${b.distance}` : name;
}

/** Totals for the summary cards. */
export function summarise(list: BookingRecord[]) {
  const paid = list.filter((b) => b.status === "paid");
  const byPkg = new Map<string, { name: string; count: number }>();
  for (const b of paid) byPkg.set(b.pkgId, { name: priceOf(b.pkgId) ? nameWithKm(priceOf(b.pkgId)!.pkg) : b.pkgName, count: (byPkg.get(b.pkgId)?.count ?? 0) + 1 });
  return {
    paid: paid.length,
    payLater: list.filter((b) => b.status === "pay-later").length,
    refunds: list.filter((b) => b.status === "refunded").length,
    refundedAmount: list.reduce((s, b) => s + (b.refunded ?? 0), 0),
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
  ["Status", (b) => statusLabel(b)],
  ["Referred by (invite page)", (b) => b.referredBy ?? ""],
  ["Came from (ad / link)", (b) => (b.utm ? [b.utm.utm_source, b.utm.utm_medium, b.utm.utm_campaign].filter(Boolean).join(" / ") : "")],
  ["Delivery", (b) => deliveryLabel(b)],
  ["Courier and tracking", (b) => [b.delivery?.courier, b.delivery?.tracking].filter(Boolean).join(" ")],
  ["Waiver accepted", (b) => (b.waiverAt ? new Date(b.waiverAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Yes")],
  ["Runner details", (b) => (b.detailsDue ? "Pending" : b.detailsAt ? "Filled" : "")],
  ["Refunded (₹)", (b) => b.refunded],
  ["Booking", (b) => b.ref],
  ["Bib no.", (b) => b.bib],
  // Paid and refunded orders both keep their Cashfree order ID (needed to find a refund in Cashfree).
  ["Order ID", (b) => (b.status === "pay-later" ? "" : (b.order ?? b.orderId))],
  ["Group", (b) => b.group],
  ["Chapter", (b) => (b.chapter === "virtual" ? "Virtual Run" : "Race Day")],
  ["Package", (b) => packageLabel(b)],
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
  ["Extra workshops", (b) => (b.addOn ? String(Number(b.addOn)) : "")],
  ["Workshop online or in person", (b) => b.attend],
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
  const doubles = possibleDoubles(list);
  const cell = (v: string | number | undefined) => {
    let s = v === undefined || v === null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const head = [...COLUMNS.map(([h]) => h), "Possible double payment"];
  const rows = [head.map((h) => cell(h)).join(","), ...list.map((b) => [...COLUMNS.map(([, f]) => cell(f(b))), cell(doubles.has(b.orderId) ? "Check" : "")].join(","))];
  return `﻿${rows.join("\r\n")}\r\n`;
}

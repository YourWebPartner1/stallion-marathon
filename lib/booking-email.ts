import { site, venue, virtualAppsLine, virtualSubmitHow, virtualWinnersLine } from "@/lib/content";
import { nameWithKm, type Pkg } from "@/lib/packages";
import type { GroupRunner } from "@/lib/group";

/** Everything a confirmed booking email needs, gathered from the Cashfree order and payment. */
export type PaidBooking = {
  ref: string;
  orderId: string;
  paymentId: string;
  method: string;
  paidAt: string;
  bankRef: string;
  pkg: Pkg;
  gst: number;
  total: number;
  runner: string;
  guardian: string;
  email: string;
  phone: string;
  details: [string, string][];
  /** For a group booking: every runner with their own package and price (the first is the person above). */
  runners?: GroupRunner[];
  /** Bib number for a single Race Day booking, once paid (groups: on each runner). */
  bib?: number;
  /** The first (or only) runner's tracker fields, the add-ons total and the GSTIN line. */
  extras?: { distance?: string; shorts?: string; pickup?: string; health?: string; workshops?: string[]; addOn?: number; attend?: string };
  addOns?: number;
  gstin?: string;
  /** Coupon used, and the rupees it took off the package prices in total. */
  coupon?: { code: string; label: string; amount: number };
  /** When it was paid, as an ISO time, for sorting. */
  paidIso: string;
  /** The same details as separate fields, for the admin list. */
  raw: { born?: string; city?: string; tshirt?: string; address?: string; emergency?: string; extra?: string };
  /** Quick booking: the runner still has to fill the "complete your details" page; its link. */
  detailsDue?: boolean;
  detailsAt?: string;
  waiverAt?: string;
  referredBy?: string;
  utm?: Record<string, string>;
  school?: string;
  checkinUrl?: string;
  /** Receipt only: what the payment is for, when it is not a run (workshop seats). */
  event?: string[];
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
/** The runner's booking page, with the status and the PDF receipt. */
export const bookingUrl = (b: { orderId: string }) => `${site.url}/booking?order=${encodeURIComponent(b.orderId)}`;
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const chapterLine = (p: Pkg) => (p.chapter === "virtual" ? "Virtual Run · 1 to 7 February 2027 · anywhere in India" : `Race Day · ${venue.date} · ${venue.name}, Hyderabad`);

function nextSteps(p: Pkg) {
  if (p.chapter === "virtual")
    return [
      "Run your distance any day between 1 and 7 February 2027, anywhere you like.",
      virtualAppsLine,
      virtualSubmitHow,
      virtualWinnersLine,
      "Your medal and goodie bag are shipped to the address you gave us.",
    ];
  return [
    `Race day is ${venue.date} at ${venue.fullName}.`,
    "BIB collection, start times and route details will be shared with you before race day.",
    ...(p.address ? ["Your BIB is delivered to the address you gave us."] : []),
  ];
}

export function rows(list: [string, string][]) {
  return list
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 0;color:#6b5a99;font-size:14px;vertical-align:top;width:42%">${esc(k)}</td><td style="padding:6px 0;color:#1e1146;font-size:14px;vertical-align:top">${esc(v)}</td></tr>`,
    )
    .join("");
}

export function shell(preheader: string, body: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Stallion Marathon</title></head>
<body style="margin:0;background:#f8f3fe;font-family:Arial,Helvetica,sans-serif">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8f3fe"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff">
<tr><td style="background:#3b1f8e;padding:24px 28px;color:#f8f3fe"><div style="font-size:12px;letter-spacing:3px;color:#f2b705">STALLION MARATHON</div><div style="font-size:13px;margin-top:4px;color:#f8f3fe;opacity:.8">${esc(site.tagline)}</div></td></tr>
<tr><td style="padding:28px">${body}</td></tr>
<tr><td style="background:#1e1146;padding:20px 28px;color:#f8f3fe;font-size:12px;line-height:1.5">
Questions? Reply to this email or write to <a href="mailto:${site.email}" style="color:#c6f432">${site.email}</a>. WhatsApp or call ${site.phoneDisplay}.<br>
${esc(site.legalName)} · <a href="${site.url}" style="color:#c6f432">${site.url.replace(/^https?:\/\//, "")}</a>
</td></tr></table></td></tr></table></body></html>`;
}

type Extras = NonNullable<PaidBooking["extras"]>;

/** A runner's tracker fields as receipt rows (single booking). */
export function extraRows(x?: Extras): [string, string][] {
  if (!x) return [];
  return [
    ...(x.distance ? ([["Race distance", x.distance]] as [string, string][]) : []),
    ...(x.workshops?.length ? ([["Workshops", x.workshops.join(", ")]] as [string, string][]) : []),
    ...(x.shorts ? ([["Shorts size", x.shorts]] as [string, string][]) : []),
    ...(x.pickup ? ([["Pick-up and drop", x.pickup]] as [string, string][]) : []),
    ...(x.health ? ([["Health check", x.health]] as [string, string][]) : []),
  ];
}

/** The same fields, short, for one line per runner (groups). */
export function extraBits(x: Extras) {
  return [
    x.distance ? `runs ${x.distance}` : "",
    x.workshops?.length ? `workshops: ${x.workshops.join(", ")}` : "",
    x.addOn ? `extra workshops ${rupees(x.addOn)}` : "",
    x.shorts ? `shorts ${x.shorts}` : "",
    x.pickup ? `pick-up: ${x.pickup}` : "",
    x.health ? `health check: ${x.health}` : "",
  ].filter(Boolean);
}

/** The runner's confirmation and payment receipt. */
export function runnerEmail(b: PaidBooking) {
  const first = (b.runner.split(" ")[0] || "runner").trim();
  const receipt: [string, string][] = [
    ["Booking number", b.ref],
    ...(b.detailsDue ? ([["Runner details", `Not filled yet. Their link (to forward on WhatsApp if needed): ${b.checkinUrl}`]] as [string, string][]) : []),
    ...(b.bib ? ([["BIB number", String(b.bib)]] as [string, string][]) : []),
    ...(b.runners?.length
      ? ([
          ["Chapter", chapterLine(b.pkg)],
          ...b.runners.map((r, i) => [`Runner ${i + 1}`, [`${r.name} · ${r.pkg.name} · ${rupees(r.price)}${r.bib ? ` · BIB ${r.bib}` : ""}`, ...extraBits(r)].join(" · ")]),
          ...(b.guardian ? [["Booked by", `${b.guardian} (parent or guardian)`]] : []),
          ["Packages", rupees(b.total - b.gst + (b.coupon?.amount ?? 0) - (b.addOns ?? 0))],
        ] as [string, string][])
      : ([
          ["Package", `${b.pkg.name} (${b.pkg.detail})`],
          ["Chapter", chapterLine(b.pkg)],
          ["Runner", b.runner],
          ...(b.guardian ? [["Parent or guardian", b.guardian]] : []),
          ["Package price", rupees(b.pkg.price)],
          ...extraRows(b.extras),
        ] as [string, string][])),
    ...(b.addOns ? ([["Extra workshops", rupees(b.addOns)]] as [string, string][]) : []),
    ...(b.coupon ? ([[`Discount (${b.coupon.code})`, `- ${rupees(b.coupon.amount)}`]] as [string, string][]) : []),
    ["GST (18%)", rupees(b.gst)],
    ["Total paid", rupees(b.total)],
    ...(b.gstin ? ([["Company and GSTIN", b.gstin]] as [string, string][]) : []),
    ["Paid on", b.paidAt],
    ["Payment method", b.method],
    ["Order ID", b.orderId],
    ["Payment ID", b.paymentId],
    ...(b.bankRef ? ([["Bank reference", b.bankRef]] as [string, string][]) : []),
  ];
  const what = b.runners?.length ? `${b.runners.length} runners` : b.pkg.name;
  const steps = nextSteps(b.pkg);
  const html = shell(
    `Booking ${b.ref} confirmed: ${what}, ${rupees(b.total)} paid.`,
    `<h1 style="margin:0 0 12px;font-size:28px;line-height:1.15;color:#1e1146">You're in, ${esc(first)}. The Stallion is waiting.</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5;color:#3d3366">Your booking for <strong>${esc(what)}</strong> is confirmed and your payment of <strong>${rupees(b.total)}</strong> is received. Keep this email: it is your receipt.</p>
<div style="background:#c6f432;color:#1e1146;padding:14px 16px;font-size:15px;margin:0 0 12px"><strong>Booking number: ${esc(b.ref)}</strong></div>${
      b.detailsDue && b.checkinUrl
        ? `<div style="border:2px solid #3b1f8e;padding:16px;margin:0 0 20px"><p style="margin:0 0 10px;font-size:16px;line-height:1.5;color:#1e1146"><strong>One more step: complete your details.</strong> We need your date of birth, T-shirt size and an emergency contact${b.pkg.address ? ", plus your delivery address" : ""}. It takes about 2 minutes.</p><a href="${b.checkinUrl}" style="display:inline-block;background:#c6f432;color:#1e1146;padding:12px 18px;text-decoration:none;font-weight:bold">Complete your details</a></div>`
        : ""
    }
<p style="margin:0 0 24px;font-size:14px;line-height:1.5;color:#3d3366"><a href="${bookingUrl(b)}" style="display:inline-block;background:#3b1f8e;color:#f8f3fe;padding:12px 18px;text-decoration:none;font-weight:bold">View your booking</a>&nbsp; Your PDF receipt is attached to this email and can be downloaded again from your booking page. All your bookings, your Virtual Run result and your certificate live on <a href="${site.url}/my-run" style="color:#3b1f8e">My Run</a>.</p>
<h2 style="margin:0 0 8px;font-size:16px;color:#3b1f8e">Payment receipt</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e4dcf5;margin-bottom:24px">${rows(receipt)}</table>
<h2 style="margin:0 0 8px;font-size:16px;color:#3b1f8e">What happens next</h2>
<ul style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.6;color:#3d3366">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
<p style="margin:0;font-size:13px;line-height:1.5;color:#6b5a99">${b.gstin ? "Your GST invoice will be made out to the company and GSTIN you gave us." : "Need a GST invoice in your company's name? Reply with your company name and GSTIN."} Tickets are non-refundable, as set out in our <a href="${site.url}/refund-policy" style="color:#3b1f8e">refund policy</a>.</p>`,
  );
  const text = [
    `You're in, ${first}. The Stallion is waiting.`,
    "",
    `Your booking for ${what} is confirmed and your payment of ${rupees(b.total)} is received.`,
    "",
    ...(b.detailsDue && b.checkinUrl ? [`One more step: complete your details (about 2 minutes): ${b.checkinUrl}`, ""] : []),
    ...receipt.map(([k, v]) => `${k}: ${v}`),
    "",
    `View your booking and download your receipt: ${bookingUrl(b)}`,
    "",
    "What happens next:",
    ...steps.map((s) => `- ${s}`),
    "",
    `Questions? ${site.email} · WhatsApp ${site.whatsappDisplay}`,
  ].join("\n");
  return { to: b.email, subject: `Booking confirmed: ${what} · ${b.ref} · Stallion Marathon`, html, text };
}

/** The team's alert, with every detail the runner entered. */
export function teamEmail(b: PaidBooking, to: string) {
  const group: [string, string][] = (b.runners ?? []).map((r, i) => [
    `Runner ${i + 1}`,
    [r.name, nameWithKm(r.pkg), rupees(r.price), r.bib && `BIB ${r.bib}`, r.guardian && `parent: ${r.guardian}`, r.born, r.tshirt && `T-shirt ${r.tshirt}`, r.address, ...extraBits(r)].filter(Boolean).join(" · "),
  ]);
  const what = b.runners?.length ? `Group of ${b.runners.length}` : nameWithKm(b.pkg);
  const all: [string, string][] = [
    ["Booking number", b.ref],
    ...(b.bib ? ([["BIB number", String(b.bib)]] as [string, string][]) : []),
    ...(group.length
      ? group
      : ([["Package", `${b.pkg.name} (${b.pkg.detail}), ${b.pkg.chapter === "virtual" ? "Virtual Run" : "Race Day"}`], ...extraRows(b.extras)] as [string, string][])),
    ["Amount", `${rupees(b.total - b.gst)} + GST ${rupees(b.gst)} = ${rupees(b.total)}${b.addOns ? ` (includes extra workshops ${rupees(b.addOns)})` : ""}`],
    ...(b.gstin ? ([["Company and GSTIN", b.gstin]] as [string, string][]) : []),
    ...(b.coupon ? ([["Coupon", `${b.coupon.code} (${b.coupon.label}): ${rupees(b.coupon.amount)} off`]] as [string, string][]) : []),
    [group.length ? "Booked by" : "Runner", b.runner],
    ...(b.guardian ? ([["Parent or guardian", b.guardian]] as [string, string][]) : []),
    ["Email", b.email],
    ["Phone", b.phone],
    ...b.details,
    ["Paid on", b.paidAt],
    ["Method", b.method],
    ["Order ID", b.orderId],
    ["Payment ID", b.paymentId],
    ...(b.bankRef ? ([["Bank reference", b.bankRef]] as [string, string][]) : []),
  ];
  const html = shell(
    `New paid booking ${b.ref}`,
    `<h1 style="margin:0 0 16px;font-size:22px;color:#1e1146">New paid booking: ${esc(what)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e4dcf5">${rows(all)}</table>
<p style="margin:16px 0 0;font-size:13px;color:#6b5a99">Reply to this email to write to the runner. The receipt is attached; the booking page is <a href="${bookingUrl(b)}" style="color:#3b1f8e">${bookingUrl(b)}</a>, and the payment is in the Cashfree dashboard under order ${esc(b.orderId)}.</p>`,
  );
  const text = [`New paid booking: ${what}`, "", ...all.map(([k, v]) => `${k}: ${v}`)].join("\n");
  return { to, replyTo: b.email, subject: `PAID ${rupees(b.total)} · ${what} · ${b.runner} · ${b.ref}`, html, text };
}

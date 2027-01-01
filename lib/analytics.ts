/**
 * Visits, clicks and bookings. Sent to Google Analytics, the Meta Pixel and Microsoft Clarity
 * once their IDs are set (NEXT_PUBLIC_GA_ID, NEXT_PUBLIC_META_PIXEL_ID, NEXT_PUBLIC_CLARITY_ID);
 * otherwise nothing leaves the browser. No names, emails, phone numbers or order page addresses
 * are ever sent.
 */
export type AnalyticsEvent =
  | "view_pricing"
  | "select_run_type"
  | "select_distance"
  | "select_package"
  | "begin_checkout"
  | "add_donation"
  | "purchase"
  | "quiz_complete"
  | "share_click"
  | "whatsapp_click"
  | "call_click"
  | "email_click"
  | "book_click"
  | "site_click"
  | "volunteer_signup"
  | "group_enquiry_submit";

type Params = Record<string, string | number | undefined>;
type Fbq = ((...a: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void; push?: unknown; loaded?: boolean; version?: string; disablePushState?: boolean };
type Clarity = ((...a: unknown[]) => void) & { q?: unknown[] };
type W = Window & { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void; fbq?: Fbq; _fbq?: Fbq; clarity?: Clarity; };

/** The website's Google Analytics and Microsoft Clarity IDs (public: they are in every page). They count on the real website only, never on test copies. */
export const GA_ID = "G-DT6V18N2MB";
export const CLARITY_ID = "1024snjdz18";
const live = typeof window !== "undefined" && window.location.hostname === "stallionmarathon.com";
const GA = process.env.NEXT_PUBLIC_GA_ID || (live ? GA_ID : "");
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
const CLARITY = process.env.NEXT_PUBLIC_CLARITY_ID || (live ? CLARITY_ID : "");

/** One person's booking, or the team's pages. Their addresses carry order numbers and private links. */
export const isPrivatePage = (path: string) => /^\/(admin|booking|check-in|my-run)(\/|$)|^\/s\/.*students/.test(path);

/** The page's address without anything personal: only the ad tags stay. */
function cleanAddress() {
  const from = new URLSearchParams(location.search), keep = new URLSearchParams();
  for (const k of [...UTM_KEYS, "gclid", "fbclid"]) if (from.has(k)) keep.set(k, from.get(k)!);
  const q = keep.toString();
  return location.origin + location.pathname + (q ? `?${q}` : "");
}

/** The page before this one. Our own pages without what follows the "?": a booking's order number is there. */
const cameFromUs = () => document.referrer.startsWith(`${location.origin}/`);
const cleanReferrer = () => (cameFromUs() ? document.referrer.split(/[?#]/)[0] : /cashfree/.test(document.referrer) ? "" : document.referrer);

// European rules need a yes before any statistics, so visitors there are not counted at all.
const inEurope = () => /^(Europe|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))/.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "");

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

/** A private page was open since the last full load: the Back button can show its address again. */
let sawPrivate = false;

/** The page Google starts on: it counts that one by itself. */
let countedByGoogle = "";

/** Starts the services on first use, so an event sent early (a paid booking) is never lost. False: not counted. */
function ready(): boolean {
  if (typeof window === "undefined" || !(GA || PIXEL || CLARITY) || location.pathname.startsWith("/admin") || inEurope()) return false;
  const w = window as W;
  if (isPrivatePage(location.pathname)) sawPrivate = true;
  const hidden = sawPrivate || (cameFromUs() && isPrivatePage(new URL(document.referrer).pathname));
  if (GA && !w.gtag) {
    w.dataLayer = w.dataLayer ?? [];
    // Google reads the "arguments" object itself, not a list.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    // Coming back from the payment page is not a new visit from Cashfree.
    w.gtag("set", { page_location: cleanAddress(), page_referrer: cleanReferrer(), page_title: document.title });
    w.gtag("config", GA, /cashfree/.test(document.referrer) ? { ignore_referrer: true } : {});
    // Last on purpose: Google counts this page as soon as it reads "js", with whatever address it knows by then.
    w.gtag("js", new Date());
    countedByGoogle = location.pathname;
    addScript(`https://www.googletagmanager.com/gtag/js?id=${GA}`);
  }
  // Meta and Clarity read this page's address and the one before it by themselves, so they never start on or after a private page.
  if (PIXEL && !w.fbq && !hidden) {
    const n: Fbq = function (...a: unknown[]) {
      if (n.callMethod) n.callMethod(...a);
      else n.queue!.push(a);
    };
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    n.disablePushState = true;
    w.fbq = w._fbq = n;
    n("set", "autoConfig", false, PIXEL);
    n("init", PIXEL);
    addScript("https://connect.facebook.net/en_US/fbevents.js");
  }
  if (CLARITY && !w.clarity && !hidden) {
    const c: Clarity = function () {
      // eslint-disable-next-line prefer-rest-params
      (c.q = c.q ?? []).push(arguments);
    };
    w.clarity = c;
    addScript(`https://www.clarity.ms/tag/${CLARITY}`);
  }
  return true;
}

/** One page view, on every page change (the site changes pages without a reload). */
export function trackPage() {
  if (!ready()) return;
  const w = window as W;
  const page = { page_location: cleanAddress(), page_title: document.title };
  w.gtag?.("set", page);
  if (countedByGoogle !== location.pathname) w.gtag?.("event", "page_view", page);
  countedByGoogle = "";
  if (!isPrivatePage(location.pathname)) w.fbq?.("track", "PageView");
}

let stopped = false;
/** No recording of a person's own booking: stopped as soon as such a page opens, and on again after it. */
export function recordPage() {
  const clarity = (window as W).clarity, hidden = isPrivatePage(location.pathname);
  if (hidden) sawPrivate = true;
  if (!clarity || hidden === stopped) return;
  clarity(hidden ? "stop" : "start");
  stopped = hidden;
}

// Meta's standard names for the events it understands; the rest go as custom events.
const META: Partial<Record<AnalyticsEvent, string>> = { view_pricing: "ViewContent", begin_checkout: "InitiateCheckout", purchase: "Purchase", group_enquiry_submit: "Lead", volunteer_signup: "Lead" };

export function track(event: AnalyticsEvent, params: Params = {}) {
  if (typeof window === "undefined") return;
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ""));
  if (ready()) {
    const w = window as W;
    w.gtag?.("event", event, clean);
    const m = META[event];
    if (isPrivatePage(location.pathname)) {
      if (PIXEL && event === "purchase") metaPurchase(Number(clean.value));
    } else {
      w.clarity?.("event", event);
      if (m) w.fbq?.("track", m, clean);
      // Plain clicks stay out of Meta: they would bury the events ads learn from.
      else if (event !== "site_click") w.fbq?.("trackCustom", event, clean);
    }
  }
  if (process.env.NODE_ENV !== "production" || localStorage.getItem("sm-debug-analytics") === "1") console.info("[analytics]", event, clean);
}

/** Tells Meta about a paid booking from the booking page without loading Meta there: the amount only, never the order. */
function metaPurchase(value: number) {
  const cookie = (n: string) => document.cookie.match(new RegExp(`(?:^|; )${n}=([^;]+)`))?.[1];
  const q = new URLSearchParams({ id: PIXEL, ev: "Purchase", dl: `${location.origin}/booking`, "cd[value]": String(value), "cd[currency]": "INR", noscript: "1" });
  for (const n of ["fbp", "fbc"]) if (cookie(`_${n}`)) q.set(n, cookie(`_${n}`)!);
  const img = new Image();
  img.referrerPolicy = "origin";
  img.src = `https://www.facebook.com/tr/?${q}`;
}

/** The ad or link a visitor first arrived from (utm_ tags), kept 90 days and saved with their booking. */
export const UTM_COOKIE = "sm_utm";
export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

/** Reads the saved first-visit tags from a Cookie header (server side). */
export function utmFromCookie(cookieHeader: string | null): Record<string, string> | undefined {
  const raw = (cookieHeader ?? "").match(new RegExp(`(?:^|;\\s*)${UTM_COOKIE}=([^;]+)`))?.[1];
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const k of [...UTM_KEYS, "landing", "referrer"]) {
      const v = parsed[k];
      if (typeof v === "string" && v) out[k] = v.slice(0, 100);
    }
    return Object.keys(out).length ? out : undefined;
  } catch {
    return undefined;
  }
}

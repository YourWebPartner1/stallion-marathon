/**
 * Analytics events (developer guide 3.6). Sent to GA4 and the Meta Pixel when
 * their IDs are set (NEXT_PUBLIC_GA_ID, NEXT_PUBLIC_META_PIXEL_ID); otherwise
 * nothing leaves the browser. No names, emails or phone numbers are ever sent.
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
  | "group_enquiry_submit";

type Params = Record<string, string | number | undefined>;
type W = Window & { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void; dataLayer?: unknown[] };

// Meta's standard names for the events it understands; the rest go as custom events.
const META: Partial<Record<AnalyticsEvent, string>> = { view_pricing: "ViewContent", begin_checkout: "InitiateCheckout", purchase: "Purchase", group_enquiry_submit: "Lead" };

export function track(event: AnalyticsEvent, params: Params = {}) {
  if (typeof window === "undefined") return;
  const w = window as W;
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ""));
  w.gtag?.("event", event, clean);
  if (w.fbq) {
    const m = META[event];
    if (m) w.fbq("track", m, event === "purchase" ? { value: clean.value, currency: "INR" } : clean);
    else w.fbq("trackCustom", event, clean);
  }
  if (process.env.NODE_ENV !== "production" || localStorage.getItem("sm-debug-analytics") === "1") console.info("[analytics]", event, clean);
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

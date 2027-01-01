"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { site } from "@/lib/content";
import { isPrivatePage, recordPage, track, trackPage, UTM_COOKIE, UTM_KEYS, type AnalyticsEvent } from "@/lib/analytics";

/** Where a visitor came from when the link has no tags of its own: an ad click, or the other site's name. */
function cameFrom(q: URLSearchParams): Record<string, string> {
  const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
  if (q.has("gclid")) return { utm_source: "google", utm_medium: "ad" };
  if (!host || host === location.hostname || /cashfree/.test(host)) return {};
  const search = host.match(/(?:^|\.)(google|bing|yahoo|duckduckgo)\./)?.[1];
  return search ? { utm_source: search, utm_medium: "search" } : { utm_source: host.slice(0, 100), utm_medium: "link" };
}

/**
 * Counts page views and clicks on every page, and keeps where the visitor first came
 * from, so each booking in the admin page shows it.
 */
export function Analytics() {
  const pathname = usePathname();

  // First landing only: keep where the visitor came from.
  useEffect(() => {
    if (document.cookie.includes(`${UTM_COOKIE}=`) || isPrivatePage(location.pathname)) return;
    const q = new URLSearchParams(location.search);
    let tags: Record<string, string> = {};
    for (const k of UTM_KEYS) if (q.get(k)) tags[k] = q.get(k)!.slice(0, 100);
    if (!Object.keys(tags).length) tags = cameFrom(q);
    if (!Object.keys(tags).length) return;
    tags.landing = location.pathname.slice(0, 100);
    if (document.referrer && !document.referrer.startsWith(location.origin)) tags.referrer = new URL(document.referrer).hostname;
    document.cookie = `${UTM_COOKIE}=${encodeURIComponent(JSON.stringify(tags))}; Max-Age=${90 * 86400}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  }, []);

  // After a moment, so the new page's own title is there.
  useEffect(() => {
    recordPage();
    const t = setTimeout(trackPage, 300);
    return () => clearTimeout(t);
  }, [pathname]);

  // Every link and button on the site. The words on it are sent only from public pages, outside forms.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>("a, button");
      if (!el) return;
      const href = el.getAttribute("href") ?? "";
      const page = location.pathname;
      if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) {
        const ours = href.includes(`/91${site.whatsapp}`) || href.includes(`/91${site.phone}`);
        return ours ? track("whatsapp_click", { page }) : track("share_click", { page, method: "whatsapp" });
      }
      if (href.startsWith("tel:")) return track("call_click", { page });
      if (href.startsWith("mailto:")) return track("email_click", { page });
      if (isPrivatePage(page) || el.closest("form")) return;
      const label = (el.getAttribute("aria-label") || el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 80);
      track(/^\/book(\/|\?|#|$)/.test(href) ? "book_click" : "site_click", { page, label, link: href.slice(0, 100) });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}

/** Fires one event when the page opens (e.g. view_pricing on price pages). */
export function TrackOnView({ event, params }: { event: AnalyticsEvent; params?: Record<string, string | number> }) {
  useEffect(() => {
    track(event, params);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per page view
  }, []);
  return null;
}

/** Purchase, once per order (a reload of the thank-you page does not count again). */
export function TrackPurchase({ orderId, value, runType, runners }: { orderId: string; value: number; runType: string; runners: number }) {
  useEffect(() => {
    const key = `sm-purchase-${orderId}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    // The short booking number only: the full order number opens the booking page.
    track("purchase", { transaction_id: orderId.replace(/-[0-9a-f]{6}$/, ""), value, currency: "INR", run_type: runType, runners });
  }, [orderId, value, runType, runners]);
  return null;
}

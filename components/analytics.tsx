"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { site } from "@/lib/content";
import { track, UTM_COOKIE, UTM_KEYS, type AnalyticsEvent } from "@/lib/analytics";

const GA = process.env.NEXT_PUBLIC_GA_ID ?? "";
const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";

/**
 * Developer guide 3.6: loads GA4 and the Meta Pixel (only once their IDs are set),
 * keeps the first-visit ad tags (utm_…) for the booking, and records WhatsApp and
 * share link clicks anywhere on the site.
 */
export function Analytics() {
  const pathname = usePathname();

  // First landing only: keep where the visitor came from.
  useEffect(() => {
    if (document.cookie.includes(`${UTM_COOKIE}=`)) return;
    const q = new URLSearchParams(location.search);
    const tags: Record<string, string> = {};
    for (const k of UTM_KEYS) if (q.get(k)) tags[k] = q.get(k)!.slice(0, 100);
    if (!Object.keys(tags).length) return;
    tags.landing = location.pathname.slice(0, 100);
    if (document.referrer && !document.referrer.startsWith(location.origin)) tags.referrer = new URL(document.referrer).hostname;
    document.cookie = `${UTM_COOKIE}=${encodeURIComponent(JSON.stringify(tags))}; Max-Age=${90 * 86400}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  }, []);

  // GA4 page views on every page change (the site changes pages without a reload).
  useEffect(() => {
    const w = window as Window & { gtag?: (...a: unknown[]) => void };
    if (GA) w.gtag?.("config", GA, { page_path: pathname });
  }, [pathname]);

  // WhatsApp chats and shares, from any link on the site.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      const href = a?.getAttribute("href") ?? "";
      if (!/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) return;
      const ev: AnalyticsEvent = href.includes(`wa.me/91${site.whatsapp}`) ? "whatsapp_click" : "share_click";
      track(ev, { page: location.pathname, method: ev === "share_click" ? "whatsapp" : undefined });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <>
      {GA && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA}');`}
          </Script>
        </>
      )}
      {PIXEL && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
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
    track("purchase", { transaction_id: orderId, value, currency: "INR", run_type: runType, runners });
  }, [orderId, value, runType, runners]);
  return null;
}

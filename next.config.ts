import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false, // no AGENTS.md written by `next dev`
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The receipt PDF reads the crest from lib/assets, so ship it with the routes that make receipts.
  outputFileTracingIncludes: {
    "/api/payments/webhook": ["./lib/assets/**"],
    "/booking/receipt": ["./lib/assets/**"],
    "/admin/master": ["./lib/assets/**"],
  },
  // Security headers on every response. (Vercel already adds Strict-Transport-Security.)
  async headers() {
    const security = [
      // Other sites may not show these pages inside a frame (stops click-jacking of the booking page).
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
      // Browsers must not guess file types.
      { key: "X-Content-Type-Options", value: "nosniff" },
      // Other sites see only our domain, never full addresses (booking pages carry an order number).
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // Features the site never uses are switched off.
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
    ];
    return [
      { source: "/:path*", headers: security },
      // Payment answers and booking pages are personal: never stored by browsers or shared caches.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      { source: "/booking/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/booking", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/check-in", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      { source: "/admin", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
  // Runner invite pages (developer guide 4.13): /r/<code> is served by /r?code=<code>.
  async rewrites() {
    return [
      { source: "/r/:code([a-z0-9]{4,12})", destination: "/r?code=:code" },
      // School and college groups (developer guide 4.8).
      { source: "/s/:code([a-z0-9]{4,12})/students", destination: "/s/students?code=:code" },
      { source: "/s/:code([a-z0-9]{4,12})", destination: "/s?code=:code" },
    ];
  },
  async redirects() {
    return [
      // Company pages were removed (Maya, 20 December 2026): old links go to Home.
      { source: "/corporate", destination: "/", permanent: false },
      { source: "/corporate/:path*", destination: "/", permanent: false },
      { source: "/challenges", destination: "/", permanent: false },
      { source: "/challenges/:path*", destination: "/", permanent: false },
      // The runner page became Categories, and Giving Back became About Us and Participating NGOs.
      // The booking form moved to /book/details when /book became the page of things to book
      // (December 2026). Links already sent out name a package, a run or an order.
      ...["pkg", "run", "order"].map((key) => ({
        source: "/book",
        has: [{ type: "query" as const, key }],
        destination: "/book/details",
        permanent: false,
      })),
      // Maya, 31 December 2026: no prize money line or page for now. Remove this line to bring the page back.
      { source: "/prizes", destination: "/official-run", permanent: false },
      { source: "/runners", destination: "/categories", permanent: false },
      { source: "/giving-back", destination: "/about", permanent: false },
      // Volunteers live at /volunteer (Maya, 5 December 2026: "Volunteers" everywhere, not
      // "Stable Squad"). Not /volunteers: browsers remember its earlier redirect to /stable-squad.
      { source: "/volunteers", destination: "/volunteer", permanent: true },
      { source: "/stable-squad", destination: "/volunteer", permanent: true },
      // One address for everyone: www and the original Vercel address move to stallionmarathon.com.
      // Matched on these exact hosts only, so Vercel's preview links keep working.
      ...["www.stallionmarathon.com", "stallion-marathon.vercel.app"].map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://stallionmarathon.com/:path*",
        permanent: true,
      })),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

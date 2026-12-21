import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

/** robots.txt: allow every page except the API, the team's admin page and personal booking pages, and point to the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/booking", "/check-in", "/my-run"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}

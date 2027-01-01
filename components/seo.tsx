import { breadcrumbs, jsonLd } from "@/lib/structured-data";

/** Facts for search engines, not shown on the page: where it sits on the site, and its event if it has one. */
export function Seo({ trail, event }: { trail: [name: string, path: string][]; event?: object }) {
  return [breadcrumbs(...trail), ...(event ? [event] : [])].map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(d) }} />);
}

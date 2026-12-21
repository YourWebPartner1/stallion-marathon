// Runs before every build (npm "prebuild"): copies the team's saved settings
// (/admin/settings: prices, banner) into lib/site-settings.json, so the built
// pages show them. On Vercel, if the store cannot be read, the build stops and
// the current site stays live, rather than going back to the old prices.
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = new URL("../lib/site-settings.json", import.meta.url);
const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/$/, "");
const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
const prefix = process.env.VERCEL_ENV === "preview" ? "test:" : "";

let saved = {};
if (url && token) {
  try {
    const res = await fetch(`${url}/get/${prefix}settings`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { result } = await res.json();
    saved = result ? JSON.parse(result) : {};
  } catch (err) {
    console.error(`pull-settings: could not read the saved settings (${err.message}).`);
    if (process.env.VERCEL === "1") process.exit(1);
  }
} else {
  // A computer without the store: the local test file.
  try {
    saved = JSON.parse(await readFile(join(tmpdir(), "stallion-bookings.json"), "utf8")).settings ?? {};
  } catch {}
}

const out = {
  prices: saved.prices ?? {},
  banner: saved.banner ?? "",
  showPlacesLeftBelow: saved.showPlacesLeftBelow ?? null,
  faq: saved.faq ?? {},
  faqAdded: saved.faqAdded ?? [],
  ngo: saved.ngo ?? {},
  savedAt: saved.updatedAt ?? null,
  builtAt: new Date().toISOString(),
};
await writeFile(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`pull-settings: ${Object.keys(out.prices).length} price change(s)${out.banner ? ", custom banner" : ""}, ${Object.keys(out.faq).length + out.faqAdded.length} FAQ edit(s), ${Object.keys(out.ngo).length} NGO edit(s).`);

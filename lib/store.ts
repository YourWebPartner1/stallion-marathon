import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Coupon, CouponRule } from "@/lib/coupons";

/**
 * Where bookings are kept for the admin list.
 *
 * Live: Upstash Redis (free), added from the Vercel dashboard, which sets
 *   KV_REST_API_URL and KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / _TOKEN).
 * Test machine without those: a JSON file in the system temp folder.
 *
 * Keys: booking:<orderId> = the booking as JSON; bookings = a sorted set of
 * order ids by time; emailed:<orderId> marks a booking whose emails went out.
 */
/** Kit delivery (Virtual Run medal and goodie bag; Premium BIB sent home): developer guide 5. */
export type Delivery = { status: "packed" | "shipped" | "delivered"; courier?: string; tracking?: string; at: string };

export type BookingRecord = {
  delivery?: Delivery;
  orderId: string;
  ref: string;
  status: "paid" | "pay-later" | "refunded";
  at: string; // ISO time: paid, or requested for pay-later
  chapter: "virtual" | "official";
  pkgId: string;
  pkgName: string;
  price: number;
  gst: number;
  total: number;
  runner: string;
  guardian?: string;
  email?: string;
  phone?: string;
  born?: string;
  city?: string;
  tshirt?: string;
  address?: string;
  emergency?: string;
  extra?: string;
  method?: string;
  paymentId?: string;
  bankRef?: string;
  /** For a runner in a group: the shared order number and a line such as "Group of 3, booked by Meera". */
  order?: string;
  group?: string;
  /** Coupon used and rupees taken off this runner's package price. */
  coupon?: string;
  discount?: number;
  /** Bib number, given when a Race Day booking is paid (see lib/bibs.ts). */
  bib?: number;
  /** Refunds (from Cashfree): when, and how much of this row (₹). A partial refund leaves the row paid. */
  refundedAt?: string;
  refunded?: number;
  /** Extra details from Maya's tracker (see lib/package-logic.ts). */
  distance?: string;
  shorts?: string;
  pickup?: string;
  health?: string;
  workshops?: string[];
  /** Extra workshops bought (older bookings: true = one). */
  addOn?: number | boolean;
  /** Virtual Run: joins the workshop online or in person. */
  attend?: string;
  gstin?: string;
  /** Quick booking: the runner still has to fill the "complete your details" page. */
  detailsDue?: boolean;
  detailsAt?: string;
  /** When the runner ticked the participant waiver box (developer guide 4.12). */
  waiverAt?: string;
  /** Referral page code (/r/<code>) the booking came through. */
  referredBy?: string;
  /** Where the visitor first came from: utm_source, utm_medium, utm_campaign … (developer guide 3.6). */
  utm?: Record<string, string>;
  /** School code (/s/<code>) the booking came through: the school coordinator sees it on their list. */
  school?: string;
};

/**
 * An order's runners (and coupon, if any), saved before payment: Cashfree's
 * order notes are too small to hold them. Used for groups and for any booking
 * with a coupon, so the discount stays exactly as it was when the runner paid.
 */
export type StoredGroup = {
  runners: {
    pkgId: string;
    name: string;
    guardian?: string;
    born?: string;
    tshirt?: string;
    address?: string;
    distance?: string;
    shorts?: string;
    pickup?: string;
    health?: string;
    workshops?: string[];
    addOn?: number | boolean;
    attend?: string;
    /** The package price (before GST) when the order was made, so a later price change never breaks this payment. */
    price?: number;
  }[];
  coupon?: CouponRule;
  /**
   * Quick booking (6 December 2026): true while the runner has not yet filled the
   * "complete your details" page. The details they send are kept here, so every
   * later re-check of the payment rebuilds the booking with them.
   */
  detailsDue?: boolean;
  detailsAt?: string;
  city?: string;
  emergency?: string;
  extra?: string;
  gstin?: string;
  /** When the runner ticked the participant waiver box (developer guide 4.12). */
  waiverAt?: string;
  /** Referral page code (/r/<code>) the booking came through. */
  referredBy?: string;
  /** Where the visitor first came from: utm_source, utm_medium, utm_campaign … (developer guide 3.6). */
  utm?: Record<string, string>;
  /** School code (/s/<code>) the booking came through: the school coordinator sees it on their list. */
  school?: string;
  createdAt: string;
};

const url = () => (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/$/, "");
const token = () => (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();
export const storeIsLive = () => Boolean(url() && token());

/**
 * Test copies (Vercel Preview) share the live database, so everything they save
 * goes under "test:". Test bookings then never reach the live admin list, the
 * master sheet or the bib numbers.
 */
const KEY_PREFIX = process.env.VERCEL_ENV === "preview" ? "test:" : "";
function scoped(command: (string | number)[]) {
  if (!KEY_PREFIX) return command;
  const [name, ...args] = command;
  // MGET takes only keys; every other command used here has its one key first.
  if (String(name).toUpperCase() === "MGET") return [name, ...args.map((k) => KEY_PREFIX + k)];
  return [name, KEY_PREFIX + args[0], ...args.slice(1)];
}

/** Runs Redis commands through Upstash's REST API in one round trip. */
async function redis(commands: (string | number)[][]): Promise<unknown[]> {
  const res = await fetch(`${url()}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands.map(scoped)),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Booking store: HTTP ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const failed = out.find((r) => r.error);
  if (failed) throw new Error(`Booking store: ${failed.error}`);
  return out.map((r) => r.result);
}

// ---- local file, for a test machine only ----
type FileDb = {
  bookings: Record<string, BookingRecord>;
  emailed: Record<string, boolean>;
  groups?: Record<string, StoredGroup>;
  coupons?: Record<string, Coupon>;
  couponUses?: Record<string, string[]>;
  bibs?: Record<string, number>;
  bibSeq?: Record<string, number>;
  refundedOrders?: Record<string, true>;
  once?: Record<string, true>;
  started?: Record<string, StartedOrder>;
  results?: Record<string, RunResult>;
  settings?: SiteSettings;
  wall?: Record<string, WallEntry>;
  referrers?: Record<string, Referrer>;
  votes?: Record<string, number>;
  schools?: Record<string, School>;
  seats?: Record<string, SeatRecord>;
};
const FILE = join(tmpdir(), "stallion-bookings.json");
async function readDb(): Promise<FileDb> {
  try {
    return JSON.parse(await readFile(FILE, "utf8"));
  } catch {
    return { bookings: {}, emailed: {} };
  }
}
async function writeDb(db: FileDb) {
  await mkdir(tmpdir(), { recursive: true });
  await writeFile(FILE, JSON.stringify(db, null, 1));
}

/**
 * Saves a booking (adds it, or updates the same order). A paid record is never
 * turned back into pay-later.
 */
export async function saveBooking(rec: BookingRecord) {
  // A refunded order stays refunded: reopening its booking page must not save it as paid again.
  if (rec.status === "paid" && (await orderRefunded(rec.order ?? rec.orderId.split("#")[0]))) return;
  const time = Date.parse(rec.at) || Date.now();
  if (storeIsLive()) {
    if (rec.status === "pay-later") {
      // NX: never overwrite an existing (possibly paid) record with a request.
      await redis([
        ["SET", `booking:${rec.orderId}`, JSON.stringify(rec), "NX"],
        ["ZADD", "bookings", "NX", time, rec.orderId],
      ]);
    } else {
      await redis([
        ["SET", `booking:${rec.orderId}`, JSON.stringify(rec)],
        ["ZADD", "bookings", time, rec.orderId],
      ]);
    }
    return;
  }
  const db = await readDb();
  if (rec.status === "pay-later" && db.bookings[rec.orderId]) return;
  db.bookings[rec.orderId] = rec;
  await writeDb(db);
}

/**
 * Claims the right to send a booking's emails: true the first time for an
 * order, false after that, so a repeated notice from Cashfree never emails the
 * runner twice. Call releaseEmail if sending then fails, so a retry can send.
 */
export async function claimEmail(orderId: string): Promise<boolean> {
  if (storeIsLive()) {
    const [r] = await redis([["SET", `emailed:${orderId}`, "1", "NX", "EX", 60 * 60 * 24 * 400]]);
    return r === "OK";
  }
  const db = await readDb();
  if (db.emailed[orderId]) return false;
  db.emailed[orderId] = true;
  await writeDb(db);
  return true;
}

export async function releaseEmail(orderId: string) {
  if (storeIsLive()) {
    await redis([["DEL", `emailed:${orderId}`]]);
    return;
  }
  const db = await readDb();
  delete db.emailed[orderId];
  await writeDb(db);
}

/**
 * Whether group bookings can be taken: always on a test machine (file), and on
 * the live site only once the database is connected, because the runners must
 * still be there when Cashfree confirms the payment.
 */
export const groupsAvailable = () => storeIsLive() || process.env.VERCEL !== "1";

export async function saveGroup(orderId: string, group: StoredGroup) {
  if (storeIsLive()) {
    await redis([["SET", `group:${orderId}`, JSON.stringify(group)]]);
    return;
  }
  const db = await readDb();
  db.groups = { ...(db.groups ?? {}), [orderId]: group };
  await writeDb(db);
}

export async function loadGroup(orderId: string): Promise<StoredGroup | null> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `group:${orderId}`]])) as [string | null];
    return v ? JSON.parse(v) : null;
  }
  return (await readDb()).groups?.[orderId] ?? null;
}

// ---- bib numbers ----

/**
 * The bib for one runner (rowId: an order id, or order id#n in a group). The
 * first call gives the next number in the package's range and keeps it; later
 * calls return the same number. Null when the range is full.
 */
export async function assignBib(rowId: string, group: string, range: { start: number; end: number }): Promise<number | null> {
  const seqKey = group.replace(/\s+/g, "-").toLowerCase();
  if (storeIsLive()) {
    const [existing] = (await redis([["GET", `bibfor:${rowId}`]])) as [string | null];
    if (existing) return Number(existing);
    const [n] = (await redis([["INCR", `bibseq:${seqKey}`]])) as [number];
    const bib = range.start + n - 1;
    if (bib > range.end) return null;
    // NX: if two notices raced, the first number given wins (the other is simply left unused).
    const [set] = await redis([["SET", `bibfor:${rowId}`, String(bib), "NX"]]);
    if (set === "OK") return bib;
    const [again] = (await redis([["GET", `bibfor:${rowId}`]])) as [string | null];
    return again ? Number(again) : bib;
  }
  const db = await readDb();
  if (db.bibs?.[rowId]) return db.bibs[rowId];
  const n = (db.bibSeq?.[seqKey] ?? 0) + 1;
  const bib = range.start + n - 1;
  if (bib > range.end) return null;
  db.bibSeq = { ...(db.bibSeq ?? {}), [seqKey]: n };
  db.bibs = { ...(db.bibs ?? {}), [rowId]: bib };
  await writeDb(db);
  return bib;
}

// ---- coupons ----

export async function listCoupons(): Promise<Coupon[]> {
  if (storeIsLive()) {
    const [codes] = (await redis([["SMEMBERS", "coupons"]])) as [string[]];
    if (!codes.length) return [];
    const [vals] = (await redis([["MGET", ...codes.map((c) => `coupon:${c}`)]])) as [(string | null)[]];
    return vals.filter((v): v is string => Boolean(v)).map((v) => JSON.parse(v) as Coupon).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return Object.values((await readDb()).coupons ?? {}).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCoupon(code: string): Promise<Coupon | null> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `coupon:${code}`]])) as [string | null];
    return v ? JSON.parse(v) : null;
  }
  return (await readDb()).coupons?.[code] ?? null;
}

export async function saveCoupon(c: Coupon) {
  if (storeIsLive()) {
    await redis([
      ["SET", `coupon:${c.code}`, JSON.stringify(c)],
      ["SADD", "coupons", c.code],
    ]);
    return;
  }
  const db = await readDb();
  db.coupons = { ...(db.coupons ?? {}), [c.code]: c };
  await writeDb(db);
}

export async function deleteCoupon(code: string) {
  if (storeIsLive()) {
    await redis([
      ["DEL", `coupon:${code}`],
      ["SREM", "coupons", code],
    ]);
    return;
  }
  const db = await readDb();
  delete db.coupons?.[code];
  await writeDb(db);
}

/** Paid bookings that used each coupon (counted once per order). */
export async function couponUses(codes: string[]): Promise<Record<string, number>> {
  if (!codes.length) return {};
  if (storeIsLive()) {
    const out = (await redis(codes.map((c) => ["SCARD", `coupon-used:${c}`]))) as number[];
    return Object.fromEntries(codes.map((c, i) => [c, out[i] ?? 0]));
  }
  const used = (await readDb()).couponUses ?? {};
  return Object.fromEntries(codes.map((c) => [c, used[c]?.length ?? 0]));
}

export async function markCouponUsed(code: string, orderId: string) {
  if (storeIsLive()) {
    await redis([["SADD", `coupon-used:${code}`, orderId]]);
    return;
  }
  const db = await readDb();
  const list = new Set(db.couponUses?.[code] ?? []);
  list.add(orderId);
  db.couponUses = { ...(db.couponUses ?? {}), [code]: [...list] };
  await writeDb(db);
}

/** Every booking, newest first. */
/** One saved booking (one runner of a group: "order#2"), or null. */
export async function getBooking(orderId: string): Promise<BookingRecord | null> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `booking:${orderId}`]])) as [string | null];
    return v ? JSON.parse(v) : null;
  }
  return (await readDb()).bookings[orderId] ?? null;
}

export async function listBookings(): Promise<BookingRecord[]> {
  if (storeIsLive()) {
    const [ids] = (await redis([["ZRANGE", "bookings", 0, -1, "REV"]])) as [string[]];
    const out: BookingRecord[] = [];
    for (let i = 0; i < ids.length; i += 200) {
      const chunk = ids.slice(i, i + 200);
      const [vals] = (await redis([["MGET", ...chunk.map((id) => `booking:${id}`)]])) as [(string | null)[]];
      for (const v of vals) if (v) out.push(JSON.parse(v));
    }
    return out;
  }
  const db = await readDb();
  return Object.values(db.bookings).sort((a, b) => b.at.localeCompare(a.at));
}

// ---- removing a booking (admin) ----

/**
 * Removes booking rows from the admin list, with their saved runners, email
 * note and bib claims. Returns the bibs the rows held (rowId -> bib).
 */
export async function removeBookingRows(order: string, rowIds: string[]): Promise<Record<string, number>> {
  const held: Record<string, number> = {};
  if (storeIsLive()) {
    if (!rowIds.length) return held;
    const bibs = (await redis(rowIds.map((id) => ["GET", `bibfor:${id}`]))) as (string | null)[];
    rowIds.forEach((id, i) => {
      if (bibs[i]) held[id] = Number(bibs[i]);
    });
    await redis([
      ...rowIds.flatMap((id) => [
        ["DEL", `booking:${id}`],
        ["ZREM", "bookings", id],
        ["DEL", `bibfor:${id}`],
      ]),
      ["DEL", `group:${order}`],
      ["DEL", `emailed:${order}`],
    ]);
    return held;
  }
  const db = await readDb();
  for (const id of rowIds) {
    if (db.bibs?.[id]) held[id] = db.bibs[id];
    delete db.bookings[id];
    delete db.bibs?.[id];
  }
  delete db.groups?.[order];
  delete db.emailed[order];
  await writeDb(db);
  return held;
}

/**
 * Gives a removed booking's bib back when it was the last one handed out in its
 * range, so the next runner gets it. An earlier number is simply left unused.
 */
export async function releaseBib(bib: number, group: string, start: number) {
  const seqKey = group.replace(/\s+/g, "-").toLowerCase();
  if (storeIsLive()) {
    const [seq] = (await redis([["GET", `bibseq:${seqKey}`]])) as [string | null];
    if (seq && bib === start + Number(seq) - 1) await redis([["DECR", `bibseq:${seqKey}`]]);
    return;
  }
  const db = await readDb();
  const seq = db.bibSeq?.[seqKey] ?? 0;
  if (bib === start + seq - 1) {
    db.bibSeq = { ...(db.bibSeq ?? {}), [seqKey]: seq - 1 };
    await writeDb(db);
  }
}

// ---- refunds ----

/** Marks a whole order as refunded, for good. */
export async function markOrderRefunded(order: string) {
  if (storeIsLive()) {
    await redis([["SET", `refunded:${order}`, "1"]]);
    return;
  }
  const db = await readDb();
  db.refundedOrders = { ...(db.refundedOrders ?? {}), [order]: true };
  await writeDb(db);
}

export async function orderRefunded(order: string): Promise<boolean> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `refunded:${order}`]])) as [string | null];
    return Boolean(v);
  }
  return Boolean((await readDb()).refundedOrders?.[order]);
}

/** Removes a runner's bib claim; returns the bib it held, if any. */
export async function dropBibClaim(rowId: string): Promise<number | null> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `bibfor:${rowId}`]])) as [string | null];
    if (v) await redis([["DEL", `bibfor:${rowId}`]]);
    return v ? Number(v) : null;
  }
  const db = await readDb();
  const bib = db.bibs?.[rowId] ?? null;
  if (bib) {
    delete db.bibs![rowId];
    await writeDb(db);
  }
  return bib;
}

/**
 * True the first time a key is claimed, false after that: stops a scheduled
 * email (reminders) going to the same person twice if the job runs again.
 */
export async function claimOnce(key: string): Promise<boolean> {
  if (storeIsLive()) {
    const [r] = await redis([["SET", `once:${key}`, "1", "NX", "EX", 60 * 60 * 24 * 400]]);
    return r === "OK";
  }
  const db = await readDb();
  if (db.once?.[key]) return false;
  db.once = { ...(db.once ?? {}), [key]: true };
  await writeDb(db);
  return true;
}

/** Undoes claimOnce, so a send that failed can be tried again on the next run. */
export async function releaseOnce(key: string) {
  if (storeIsLive()) {
    await redis([["DEL", `once:${key}`]]);
    return;
  }
  const db = await readDb();
  if (db.once) delete db.once[key];
  await writeDb(db);
}

// ---- started but unpaid orders (abandoned-booking reminder, developer guide 4.2) ----

/** A payment that was opened: who, what, and when. Kept 7 days. */
export type StartedOrder = {
  orderId: string;
  ref: string;
  name: string;
  email: string;
  pkgId: string;
  pkgName: string;
  total: number;
  at: string;
};

export async function saveStarted(o: StartedOrder) {
  const time = Date.parse(o.at) || Date.now();
  if (storeIsLive()) {
    await redis([
      ["SET", `started:${o.orderId}`, JSON.stringify(o), "EX", 60 * 60 * 24 * 7],
      ["ZADD", "started", time, o.orderId],
      ["ZREMRANGEBYSCORE", "started", 0, Date.now() - 7 * 24 * 3600_000],
    ]);
    return;
  }
  const db = await readDb();
  db.started = { ...(db.started ?? {}), [o.orderId]: o };
  await writeDb(db);
}

/** Orders opened between two times (ms), oldest first. */
export async function listStarted(from: number, to: number): Promise<StartedOrder[]> {
  if (storeIsLive()) {
    const [ids] = (await redis([["ZRANGE", "started", from, to, "BYSCORE"]])) as [string[]];
    if (!ids.length) return [];
    const [vals] = (await redis([["MGET", ...ids.map((id) => `started:${id}`)]])) as [(string | null)[]];
    return vals.filter((v): v is string => Boolean(v)).map((v) => JSON.parse(v) as StartedOrder);
  }
  return Object.values((await readDb()).started ?? {})
    .filter((o) => {
      const t = Date.parse(o.at);
      return t >= from && t <= to;
    })
    .sort((a, b) => a.at.localeCompare(b.at));
}

// ---- virtual run results (runner area, developer guide 4.13) ----

/** A runner's virtual-run result: what they sent, and the team's review. One per booking row. */
export type RunResult = {
  rowId: string;
  order: string;
  ref: string;
  email: string;
  runner: string;
  pkgId: string;
  distance: string;
  ranOn: string;
  time: string;
  link?: string;
  /** Where the screenshot is kept (see lib/uploads.ts). */
  file?: string;
  status: "pending" | "approved" | "rejected";
  reason?: string;
  at: string;
  reviewedAt?: string;
};

export async function saveResult(r: RunResult) {
  if (storeIsLive()) {
    await redis([
      ["SET", `result:${r.rowId}`, JSON.stringify(r)],
      ["ZADD", "results", Date.parse(r.at) || Date.now(), r.rowId],
    ]);
    return;
  }
  const db = await readDb();
  db.results = { ...(db.results ?? {}), [r.rowId]: r };
  await writeDb(db);
}

export async function getResult(rowId: string): Promise<RunResult | null> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `result:${rowId}`]])) as [string | null];
    return v ? JSON.parse(v) : null;
  }
  return (await readDb()).results?.[rowId] ?? null;
}

/** Every result, newest first. */
export async function listResults(): Promise<RunResult[]> {
  if (storeIsLive()) {
    const [ids] = (await redis([["ZRANGE", "results", 0, -1, "REV"]])) as [string[]];
    const out: RunResult[] = [];
    for (let i = 0; i < ids.length; i += 200) {
      const chunk = ids.slice(i, i + 200);
      const [vals] = (await redis([["MGET", ...chunk.map((id) => `result:${id}`)]])) as [(string | null)[]];
      for (const v of vals) if (v) out.push(JSON.parse(v));
    }
    return out;
  }
  return Object.values((await readDb()).results ?? {}).sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * What the team can change on /admin/settings without a developer (developer guide 5).
 * Place limits and the runner counter apply at once; prices and the banner when the site is published again.
 */
export type SiteSettings = {
  /** Package id → price in rupees before GST. */
  prices?: Record<string, number>;
  /** Package group (as in Maya's tracker) → places; null = no limit. */
  places?: Record<string, number | null>;
  showPlacesLeftBelow?: number;
  bookingCountShowsFrom?: number;
  /** The top banner's message; empty = the automatic dates. */
  banner?: string;
  /** FAQ edits, keyed by the site's own question: new wording, or hidden. */
  faq?: Record<string, { q?: string; a?: string; hidden?: boolean }>;
  /** Questions the team added. */
  faqAdded?: { group: string; q: string; a: string }[];
  /** NGO partner text, keyed by the NGO's name. */
  ngo?: Record<string, { about?: string; url?: string }>;
  updatedAt?: string;
  /** The last changes, newest first, so the team can see what changed and when. */
  history?: { at: string; what: string }[];
};

export async function getSettings(): Promise<SiteSettings> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", "settings"]])) as [string | null];
    return v ? JSON.parse(v) : {};
  }
  return (await readDb()).settings ?? {};
}

export async function saveSettings(s: SiteSettings) {
  if (storeIsLive()) {
    await redis([["SET", "settings", JSON.stringify(s)]]);
    return;
  }
  const db = await readDb();
  db.settings = s;
  await writeDb(db);
}

/** Wall of Hoofprints (developer guide 7, P3): runners who chose to show their name. Keyed by booking row. */
export type WallEntry = { rowId: string; email: string; name: string; city?: string; run: string; at: string };

export async function setWall(entry: WallEntry | null, rowId: string) {
  if (storeIsLive()) {
    await redis(entry ? [["SET", `wall:${rowId}`, JSON.stringify(entry)], ["ZADD", "wall", Date.parse(entry.at), rowId]] : [["DEL", `wall:${rowId}`], ["ZREM", "wall", rowId]]);
    return;
  }
  const db = await readDb();
  db.wall ??= {};
  if (entry) db.wall[rowId] = entry;
  else delete db.wall[rowId];
  await writeDb(db);
}

export async function listWall(): Promise<WallEntry[]> {
  if (storeIsLive()) {
    const [ids] = (await redis([["ZRANGE", "wall", 0, -1]])) as [string[]];
    if (!ids.length) return [];
    const [vals] = (await redis([["MGET", ...ids.map((id) => `wall:${id}`)]])) as [(string | null)[]];
    return vals.filter((v): v is string => Boolean(v)).map((v) => JSON.parse(v));
  }
  return Object.values((await readDb()).wall ?? {}).sort((a, b) => a.at.localeCompare(b.at));
}

/** Referral pages (developer guide 4.13, P3): a short code per runner, /r/<code>. */
export type Referrer = { code: string; email: string; name: string; at: string };

export async function getReferrer(code: string): Promise<Referrer | null> {
  if (!/^[a-z0-9]{4,12}$/.test(code)) return null;
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `referrer:${code}`]])) as [string | null];
    return v ? JSON.parse(v) : null;
  }
  return (await readDb()).referrers?.[code] ?? null;
}

export async function saveReferrer(r: Referrer) {
  if (storeIsLive()) {
    await redis([["SET", `referrer:${r.code}`, JSON.stringify(r)]]);
    return;
  }
  const db = await readDb();
  db.referrers ??= {};
  db.referrers[r.code] = r;
  await writeDb(db);
}

/** Name-the-stallion vote: one count per name. */
export async function addVote(name: string) {
  if (storeIsLive()) {
    await redis([["HINCRBY", "stallion-vote", name, 1]]);
    return;
  }
  const db = await readDb();
  db.votes ??= {};
  db.votes[name] = (db.votes[name] ?? 0) + 1;
  await writeDb(db);
}

export async function voteCounts(): Promise<Record<string, number>> {
  if (storeIsLive()) {
    const [flat] = (await redis([["HGETALL", "stallion-vote"]])) as [string[] | Record<string, string>];
    const out: Record<string, number> = {};
    if (Array.isArray(flat)) for (let i = 0; i < flat.length; i += 2) out[flat[i]] = Number(flat[i + 1]);
    else for (const [k, v] of Object.entries(flat ?? {})) out[k] = Number(v);
    return out;
  }
  return (await readDb()).votes ?? {};
}

/**
 * School and college groups (developer guide 4.8): the team makes a school here,
 * students book through its link (/s/<code>), and the coordinator follows them on
 * a private page. The coordinator can also send a whole class list at once.
 */
export type School = {
  code: string;
  name: string;
  city?: string;
  coordinator: string;
  email: string;
  phone?: string;
  /** Secret for the coordinator's page. */
  key: string;
  at: string;
  lists?: { at: string; rows: number; csv: string }[];
};

export async function saveSchool(s: School) {
  if (storeIsLive()) {
    await redis([["SET", `school:${s.code}`, JSON.stringify(s)], ["ZADD", "schools", Date.parse(s.at), s.code]]);
    return;
  }
  const db = await readDb();
  db.schools ??= {};
  db.schools[s.code] = s;
  await writeDb(db);
}

export async function getSchool(code: string): Promise<School | null> {
  if (!/^[a-z0-9]{4,12}$/.test(code)) return null;
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `school:${code}`]])) as [string | null];
    return v ? JSON.parse(v) : null;
  }
  return (await readDb()).schools?.[code] ?? null;
}

export async function listSchools(): Promise<School[]> {
  if (storeIsLive()) {
    const [codes] = (await redis([["ZRANGE", "schools", 0, -1, "REV"]])) as [string[]];
    if (!codes.length) return [];
    const [vals] = (await redis([["MGET", ...codes.map((c) => `school:${c}`)]])) as [(string | null)[]];
    return vals.filter((v): v is string => Boolean(v)).map((v) => JSON.parse(v));
  }
  return Object.values((await readDb()).schools ?? {}).sort((a, b) => b.at.localeCompare(a.at));
}

/** Workshop seats booked by people who are not running, paid online (see lib/seats.ts). Prices in rupees. */
export type SeatRecord = {
  orderId: string;
  ref: string;
  status: "started" | "paid" | "refunded";
  at: string;
  workshops: string[];
  /** One day and time for all the workshops (bookings before 31 December 2026), or the first of `sessions`. */
  day: string;
  time: string;
  /** Each workshop with its own day and time, since workshops are held in February and in March. */
  sessions?: { workshop: string; day: string; time: string }[];
  people: number;
  name: string;
  phone: string;
  email: string;
  price: number;
  gst: number;
  total: number;
  paidIso?: string;
  paidAt?: string;
  method?: string;
  paymentId?: string;
  bankRef?: string;
  refunded?: number;
};

export async function saveSeat(s: SeatRecord) {
  if (storeIsLive()) {
    // Listed for the team only once paid; a payment that was never finished is dropped after 30 days.
    await redis(
      s.status === "started"
        ? [["SET", `seat:${s.orderId}`, JSON.stringify(s), "EX", 60 * 60 * 24 * 30]]
        : [["SET", `seat:${s.orderId}`, JSON.stringify(s)], ["ZADD", "seats", Date.parse(s.at), s.orderId]],
    );
    return;
  }
  const db = await readDb();
  db.seats = { ...(db.seats ?? {}), [s.orderId]: s };
  await writeDb(db);
}

export async function getSeat(orderId: string): Promise<SeatRecord | null> {
  if (storeIsLive()) {
    const [v] = (await redis([["GET", `seat:${orderId}`]])) as [string | null];
    return v ? JSON.parse(v) : null;
  }
  return (await readDb()).seats?.[orderId] ?? null;
}

/** Paid (and refunded) workshop seats, newest first. */
export async function listSeats(): Promise<SeatRecord[]> {
  if (storeIsLive()) {
    const [ids] = (await redis([["ZRANGE", "seats", 0, -1, "REV"]])) as [string[]];
    if (!ids.length) return [];
    const [vals] = (await redis([["MGET", ...ids.map((id) => `seat:${id}`)]])) as [(string | null)[]];
    return vals.filter((v): v is string => Boolean(v)).map((v) => JSON.parse(v));
  }
  return Object.values((await readDb()).seats ?? {})
    .filter((s) => s.status !== "started")
    .sort((a, b) => b.at.localeCompare(a.at));
}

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
export type BookingRecord = {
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
  addOn?: boolean;
  gstin?: string;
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
    addOn?: boolean;
  }[];
  coupon?: CouponRule;
  /** Company name and GSTIN for a tax invoice (optional). */
  gstin?: string;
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

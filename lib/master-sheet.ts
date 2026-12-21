import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { raceDistance, trackerPackage } from "@/lib/bibs";
import { needs, pinOf, WORKSHOP_CAPACITY } from "@/lib/package-logic";
import { priceOf } from "@/lib/packages";
import type { BookingRecord } from "@/lib/store";

/**
 * The master sheet: Maya's booking tracker (lib/assets/stallion-booking-tracker.xlsx)
 * with every website booking written into its "Bookings" sheet. Everything
 * else in her workbook (README, Package Logic, Bib Ranges, Workshops, Summary,
 * Settings, dropdowns, colours and formulas) is kept exactly; Excel
 * recalculates the totals when the file opens.
 *
 * Columns A to AC are hers. Three columns are added at the end so payments can
 * be matched: AD Amount paid, AE Order / payment ID, AF Coupon.
 */
const TEMPLATE = join(process.cwd(), "lib/assets/stallion-booking-tracker.xlsx");
const BOOKINGS = "xl/worksheets/sheet4.xml";
const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "AA", "AB", "AC", "AD", "AE", "AF"];
const TEMPLATE_LAST = 501; // the template's formulas and dropdowns run to row 501

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Days since 30 Dec 1899, as Excel stores dates. */
const serialFromUtc = (ms: number) => Math.floor(ms / 86_400_000) + 25569;
const istSerial = (iso: string) => serialFromUtc(Date.parse(iso) + 5.5 * 3_600_000);
const dobSerial = (ymd: string) => {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? serialFromUtc(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
};

/** One booking as the tracker's columns (A to AF). Numbers stay numbers, so Excel can count them. */
function columns(b: BookingRecord): Record<string, string | number | null> {
  const pkg = priceOf(b.pkgId)?.pkg;
  const [dob, gender] = (b.born ?? "").split(/,\s*/);
  const em = (b.emergency ?? "").match(/^(.*?)[,(]\s*([+\d][\d\s-]{6,})\)?\s*$/);
  const n = b.orderId.includes("#") ? b.orderId.split("#")[1] : "";
  const mustang = pkg ? needs(pkg).picks === "all" : false;
  const org = (b.extra ?? "").match(/Organisation:\s*([^,]+)/)?.[1]?.trim() ?? "";
  return {
    A: n ? `${b.ref}/${n}` : b.ref,
    B: istSerial(b.at),
    C: pkg ? trackerPackage(pkg) : b.pkgName,
    D: b.status === "paid" ? "Paid" : b.status === "refunded" ? "Refunded" : "Pending",
    E: b.runner,
    F: b.phone ?? "",
    G: b.email ?? "",
    H: dob ? dobSerial(dob) : null,
    I: gender ?? "",
    J: b.distance ?? (pkg ? raceDistance(pkg) : ""),
    K: b.tshirt ?? "",
    L: b.shorts ?? "",
    M: em ? em[1].trim() : (b.emergency ?? ""),
    N: em ? em[2].trim() : "",
    // Every booking accepts the waiver before it can be sent; newer ones also keep when (developer guide 4.12).
    O: b.waiverAt ? `Yes, ${new Date(b.waiverAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}` : "Yes",
    P: b.guardian ? `${b.guardian} (consent given)` : "",
    Q: [org, b.gstin].filter(Boolean).join(" · "),
    R: pkg?.address ? "Delivery" : "Collect",
    S: b.address ?? "",
    T: pinOf(b.address ?? ""),
    U: b.pickup ?? "",
    V: b.health ?? "",
    W: mustang ? "" : (b.workshops?.[0] ?? ""),
    X: mustang ? "" : (b.workshops?.[1] ?? ""),
    Y: b.addOn ? "Yes" : "No",
    Z: b.bib ?? null,
    AB: "No",
    AC: "",
    AD: b.status === "paid" ? b.total : null,
    AE: b.paymentId ? `${b.order ?? b.orderId} / ${b.paymentId}` : "",
    AF: b.coupon ? `${b.coupon} (-₹${b.discount ?? 0})` : "",
  };
}

function bibCheck(r: number, last: number) {
  return xml(
    `IF(Z${r}="","",IFERROR(IF(COUNTIF($Z$2:$Z$${last},Z${r})>1,"DUPLICATE",IF(AND(Z${r}>=INDEX('Bib Ranges'!$B$2:$B$8,MATCH(C${r},'Bib Ranges'!$A$2:$A$8,0)),Z${r}<=INDEX('Bib Ranges'!$C$2:$C$8,MATCH(C${r},'Bib Ranges'!$A$2:$A$8,0))),"OK","OUT OF RANGE")),"NO RANGE"))`,
  );
}

/** Builds the master workbook. `list` may be in any order; rows go oldest first. */
export async function masterSheet(list: BookingRecord[]): Promise<Uint8Array> {
  const files = unzipSync(new Uint8Array(await readFile(TEMPLATE)));
  let sheet = strFromU8(files[BOOKINGS]);

  // Each column's style, taken from the template's first empty row (row 3).
  const row3 = sheet.match(/<row r="3"[^>]*>([\s\S]*?)<\/row>/)?.[1] ?? "";
  const style: Record<string, string> = {};
  for (const m of row3.matchAll(/<c r="([A-Z]+)3" s="(\d+)"/g)) style[m[1]] = m[2];
  const headerStyle = sheet.match(/<c r="A1" s="(\d+)"/)?.[1] ?? "0";
  for (const c of ["AD", "AE", "AF"]) style[c] = style.A;

  const rows = [...list].sort((a, b) => a.at.localeCompare(b.at) || a.orderId.localeCompare(b.orderId));
  const lastData = rows.length + 1;
  const last = Math.max(TEMPLATE_LAST, lastData);

  const cell = (col: string, r: number, v: string | number | null) => {
    const s = style[col] ?? style.A;
    if (v === null || v === "") return `<c r="${col}${r}" s="${s}"/>`;
    if (typeof v === "number") return `<c r="${col}${r}" s="${s}" t="n"><v>${v}</v></c>`;
    return `<c r="${col}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
  };
  const rowXml = (r: number, values: Record<string, string | number | null> | null) =>
    `<row r="${r}">${COLS.map((col) =>
      col === "AA" ? `<c r="AA${r}" s="${style.AA}" t="str"><f>${bibCheck(r, last)}</f><v></v></c>` : cell(col, r, values ? (values[col] ?? null) : null),
    ).join("")}</row>`;

  // Header: Maya's row 1, plus the three added columns.
  const header = sheet.match(/<row r="1"[^>]*>[\s\S]*?<\/row>/)![0].replace(
    "</row>",
    ["Amount paid (₹, incl. GST)", "Order / payment ID", "Coupon"].map((h, i) => `<c r="${COLS[29 + i]}1" s="${headerStyle}" t="inlineStr"><is><t>${xml(h)}</t></is></c>`).join("") + "</row>",
  );
  const body: string[] = [header];
  for (let r = 2; r <= last; r++) body.push(rowXml(r, r <= lastData ? columns(rows[r - 2]) : null));
  sheet = sheet.replace(/<sheetData>[\s\S]*<\/sheetData>/, `<sheetData>${body.join("")}</sheetData>`);

  // Widths for the added columns, and the sheet's size, filter and dropdown ranges.
  sheet = sheet.replace("</cols>", '<col width="16" customWidth="1" min="30" max="30"/><col width="34" customWidth="1" min="31" max="31"/><col width="18" customWidth="1" min="32" max="32"/></cols>');
  sheet = sheet.replace(/<dimension ref="[^"]*"\/>/, `<dimension ref="A1:AF${last}"/>`).replace(/<autoFilter ref="[^"]*"\/>/, `<autoFilter ref="A1:AF${last}"/>`);
  if (last > TEMPLATE_LAST) {
    sheet = sheet.replace(/sqref="([A-Z]+)2:([A-Z]+)501"/g, `sqref="$12:$2${last}"`);
    // Summary, Bib Ranges and Workshops count rows 2 to 501; widen them to every booking.
    for (const name of ["xl/worksheets/sheet5.xml", "xl/worksheets/sheet6.xml", "xl/worksheets/sheet7.xml"]) {
      files[name] = strToU8(strFromU8(files[name]).replace(/<f>([\s\S]*?)<\/f>/g, (_, f: string) => `<f>${f.replace(/(\$[A-Z]{1,3}\$)501\b/g, `$1${last}`)}</f>`));
    }
  }
  files[BOOKINGS] = strToU8(sheet);

  // Workshops tab: capacity (D2:D13) is the website's, so its "Seats left" matches the booking picker.
  files["xl/worksheets/sheet6.xml"] = strToU8(
    strFromU8(files["xl/worksheets/sheet6.xml"]).replace(/(<c r="D(?:[2-9]|1[0-3])"[^>]*>)<v>\d+<\/v>/g, `$1<v>${WORKSHOP_CAPACITY}</v>`)
      .replace(
        "Capacity of 50 per workshop is a placeholder (your range is 30-100); dates are TBD until fixed.",
        `Capacity: ${WORKSHOP_CAPACITY} per workshop, the same for all (Maya: 30 to 100). Dates coming soon.`,
      ),
  );

  // The README note about the example row no longer applies.
  files["xl/worksheets/sheet1.xml"] = strToU8(
    strFromU8(files["xl/worksheets/sheet1.xml"]).replace(
      "One row per booking. Paste or sync website bookings here. Row 2 is an example; delete it before use.",
      `One row per booking, filled from the website on ${new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" })}. Download again from the admin page for the latest.`,
    ),
  );
  return zipSync(files, { level: 6 });
}

"use client";

import { loadCheckout, MODE, ONLINE } from "@/lib/checkout-client";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { isMinor, parentConsentNote } from "@/lib/age";
import { trackerPackage } from "@/lib/bibs";
import { fromPrice, showPlacesLeftBelow, site } from "@/lib/content";
import type { CouponRule } from "@/lib/coupons";
import {
  ADULT_SIZES,
  GENDERS,
  groupPrice,
  KID_SIZES,
  MAX_RUNNERS,
  type ExtraRunner,
} from "@/lib/group";
import { packages, pkgFromQuery, priceOf, queryForPkg, runFromQuery, type Pkg } from "@/lib/packages";
import { heldProblem, ADD_ON_PRICE, needs, picksRequired, type RunnerExtras } from "@/lib/package-logic";
import { TrackerFields, WorkshopPicker } from "@/components/tracker-fields";
import { track } from "@/lib/analytics";

/** A short booking reference, such as SM-4F7K2Q, for the team and the runner to quote. */
function makeRef() {
  return `SM-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.floor(
    Math.random() * 1296,
  )
    .toString(36)
    .toUpperCase()
    .padStart(2, "0")}`;
}

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Race Day categories shown as one box with a distance dropdown (Maya, 7 December 2026). */
const DROPDOWN_GROUPS: Record<string, { title: string; detail: string }> = {
  "Stud, kids under 12": { title: "Kids run (Stud)", detail: "Fun run for children under 12 · 1, 2 or 3 km" },
  Basic: { title: "Basic", detail: "Fun run, untimed · T-shirt, BIB, breakfast" },
  Standard: { title: "Standard", detail: "Timed run · finisher medal, goodie bag, a workshop" },
  Premium: { title: "Premium", detail: "Timed run · BIB delivered home, health check-up, more" },
};

/** A distance as the dropdown shows it: "5 km", "1 km". */
const distanceOf = (p: Pkg) => p.name.replace(/^Stud /, "").replace(/ (Basic|Standard|Premium)$/, "");

function CategoryPicker({
  title,
  detail,
  items,
  chosenId,
  onChoose,
  left,
  badge,
}: {
  badge?: string;
  title: string;
  detail: string;
  items: Pkg[];
  chosenId: string;
  onChoose: (id: string) => void;
  /** Places left in this category (one count for all its distances), or null when there is no limit. */
  left: number | null;
}) {
  const chosen = items.find((p) => p.id === chosenId);
  const soldOut = left === 0;
  const from = Math.min(...items.map((p) => p.price));
  const id = `cat-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div
      className={`grid gap-4 border-2 p-4 transition-colors sm:grid-cols-[minmax(0,1fr)_minmax(240px,42%)] sm:items-center sm:p-5 ${chosen ? "border-[#3b1f8e] bg-[#f2b705]/25" : "border-ink/20 bg-navy"}`}
    >
      <div className="flex flex-col gap-1">
        <p className="m-0 flex flex-wrap items-center gap-2 text-[clamp(22px,1.7vw,28px)] font-bold leading-tight">
          {title}
          {badge && <span className="bg-[#3b1f8e] px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-[#f8f3fe]">{badge}</span>}
          {chosen && (
            <span className="text-base font-bold text-[#3b1f8e]" aria-hidden>
              ✓
            </span>
          )}
        </p>
        <p className="m-0 text-sm leading-snug text-ink/70">{detail}</p>
        {soldOut ? (
          <p className="m-0 mt-1 w-fit bg-[#b42318] px-2 py-0.5 text-sm font-bold uppercase tracking-wide text-white">Sold out</p>
        ) : left != null && left <= showPlacesLeftBelow ? (
          <p className="m-0 mt-1 text-sm font-bold text-[#b42318]">Only {left} {left === 1 ? "place" : "places"} left</p>
        ) : null}
        <p className="m-0 mt-1 text-base">
          {chosen ? (
            <>
              <strong className="text-[1.4rem] font-extrabold tabular-nums">{rupees(chosen.price)}</strong>{" "}
              <span className="text-sm text-ink/70">+ GST · {distanceOf(chosen)} selected</span>
            </>
          ) : (
            <span className="text-ink/80">
              From <strong className="font-extrabold tabular-nums">{rupees(from)}</strong> + GST
            </span>
          )}
        </p>
      </div>
      <div>
        <label htmlFor={id} className="text-sm font-semibold text-ink/80">
          Choose your distance
        </label>
        <select
          id={id}
          disabled={soldOut}
          value={chosen ? chosen.id : ""}
          onChange={(e) => e.target.value && onChoose(e.target.value)}
          className={`mt-2 block w-full cursor-pointer rounded-none border-2 px-4 py-3 text-lg font-semibold leading-tight disabled:cursor-not-allowed disabled:opacity-50 ${chosen ? "border-[#3b1f8e] bg-[#f2b705] text-[#1e1146]" : "border-[#3b1f8e]/50 bg-transparent text-ink"}`}
        >
          <option value="">{soldOut ? "Sold out" : "Select a distance"}</option>
          {items.map((p) => (
            <option key={p.id} value={p.id}>
              {distanceOf(p)} · {rupees(p.price)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** What a package is, in plain words, for the package picker. */
const plainName = (p: Pkg) =>
  p.chapter === "virtual"
    ? p.id === "v-50"
      ? "50 km over 2 days"
      : p.detail
    : p.kid
      ? `Kids run ${p.name.replace("Stud ", "")}`
      : p.name;
/** Says which run it is: "Virtual Run, 5 km". */
const fullName = (p: Pkg) => (p.chapter === "virtual" ? `Virtual Run, ${plainName(p)}` : plainName(p));
const plainDetail = (p: Pkg) =>
  p.chapter === "virtual" ? `${p.name} · virtual run` : p.kid ? "Stud · for children under 12" : p.detail;
const input =
  "mt-2 block w-full rounded-none border border-ink/30 bg-transparent px-4 py-3 text-base leading-[1.3] text-ink focus:border-ink focus:outline-2 focus:outline-offset-2 focus:outline-gold user-invalid:border-2 user-invalid:border-[#b42318] user-invalid:focus:border-[#b42318]";
const tick =
  "mt-1 size-5 shrink-0 accent-[#3b1f8e] user-invalid:outline-2 user-invalid:outline-[#b42318]";

// The package named in the address (?pkg= or ?run=&distance=), read without blocking the page from being pre-rendered.
const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};
const readPkg = () => pkgFromQuery(new URLSearchParams(window.location.search));
const readRun = () => runFromQuery(new URLSearchParams(window.location.search));

function Field({
  id,
  label,
  optional,
  wide,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={id} className="text-sm text-ink/70">
        {label}
        {optional && " (optional)"}
      </label>
      {children}
    </div>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="float-left mb-4 flex w-full items-center gap-3 p-0">
        {n > 0 && (
          <span className="grid size-9 place-items-center rounded-full bg-[#3b1f8e] text-sm text-[#f8f3fe]">{n}</span>
        )}
        <span className="display text-[clamp(24px,1.89vw,36px)] leading-none">
          {title}
        </span>
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

// Built but not yet approved by Maya (29 November 2026): set to true once she agrees.
const GROUP_BOOKING = false;
// Maya (6 December 2026): no long forms before paying. The booking asks only for the
// name, phone and email (and the workshop add-on for Basic); everything else is filled
// after payment on the "complete your details" page (/check-in), linked on the
// confirmation page and in the email. Set to false to bring back the full form.
const QUICK_BOOKING = true;
const COUPONS = false;
type Verified = {
  ok?: boolean;
  attempted?: boolean;
  error?: string;
  status?: string;
  ref?: string;
  pkgName?: string;
  total?: number;
  name?: string;
};

/** Asks our server whether Cashfree has the order as paid; retries briefly, as the status can lag a moment. */
async function verify(
  orderId: string,
  tries = 3,
): Promise<{ ok: boolean; data: Verified }> {
  for (let i = 0; ; i++) {
    const res = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    }).catch(() => null);
    const data: Verified = res
      ? await res.json().catch(() => ({}))
      : { error: "Network error." };
    if (res?.ok && data.ok) return { ok: true, data };
    if (i >= tries - 1 || data.status !== "ACTIVE") return { ok: false, data };
    await new Promise((r) => setTimeout(r, 1500));
  }
}

/** The message when a payment window is closed or a payment does not go through. */
function notCompleted(reason?: string) {
  const why =
    reason && !/abort|cancel|closed|dropped/i.test(reason)
      ? ` (${reason.replace(/[.\s]+$/, "")})`
      : "";
  return `Payment not completed${why}. Please try again.`;
}

// The open payment, kept for this browser tab so a reload or a Back press can still find a payment that went through.
const PENDING = "sm-pending-payment";
function remember(orderId: string) {
  try {
    sessionStorage.setItem(
      PENDING,
      JSON.stringify({ orderId, at: Date.now() }),
    );
  } catch {}
}
function forget() {
  try {
    sessionStorage.removeItem(PENDING);
  } catch {}
}
function recall(): string {
  try {
    const v = JSON.parse(sessionStorage.getItem(PENDING) ?? "null");
    return v && typeof v.orderId === "string" && Date.now() - v.at < 30 * 60_000
      ? v.orderId
      : "";
  } catch {
    return "";
  }
}

/** Runner 1's delivery address with the PIN code added (the tracker keeps the PIN in its own column). */
function withPin(get: (k: string) => string) {
  const a = get("address");
  const pin = get("pin");
  return pin && !a.includes(pin) ? `${a}${a ? ", " : ""}PIN ${pin}` : a;
}

/** A runner's tracker fields as WhatsApp lines. */
function trackerLines(x: RunnerExtras) {
  return [
    ...(x.distance ? [`Race distance: ${x.distance}`] : []),
    ...(x.shorts ? [`Shorts: ${x.shorts}`] : []),
    ...(x.pickup ? [`Pick-up and drop: ${x.pickup}`] : []),
    ...(x.health ? [`Health check: ${x.health}`] : []),
    ...(x.addOn ? [`Extra workshops: ${x.addOn} (₹${ADD_ON_PRICE} + GST each)`] : []),
    ...(x.attend ? [`Workshop: ${x.attend}`] : []),
    ...(x.workshops?.length ? [`Workshops: ${x.workshops.join(", ")}`] : []),
  ];
}

/** Every payment ends on the booking status page, which checks the order with Cashfree itself. */
function goToBooking(orderId: string) {
  // A full page load on purpose: the status page is rendered fresh on the server from Cashfree's record.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/booking?order=${encodeURIComponent(orderId)}`);
}

// The runner's details, kept for this tab while paying, so "Try again" after a failed payment does not mean typing it all again.
const DRAFT = "sm-booking-draft";
const DRAFT_FIELDS = [
  "name",
  "guardian",
  "dob",
  "gender",
  "phone",
  "email",
  "city",
  "tshirt",
  "address",
  "emergency",
  "emergencyPhone",
  "organisation",
  "gstin",
  "notes",
  "pin",
];

// The order coming back in the address (?order=) after a full-page payment, as some in-app browsers do.
// Only on the booking form's own address: while the app moves between pages, the old address (/booking?order=) can still be showing.
const readOrder = () =>
  window.location.pathname === "/book/details"
    ? (new URLSearchParams(window.location.search).get("order") ?? "")
    : "";

/**
 * The booking form: chapter, package, runner details, then a summary with GST.
 * Pay now opens Cashfree's checkout (UPI, cards, net banking) on the page; the
 * server sets the amount and checks the payment with Cashfree. The WhatsApp
 * request stays as the pay-later option, and is the only option until the
 * Cashfree keys are set.
 */
export function BookingForm() {
  const fromUrl = useSyncExternalStore(subscribe, readPkg, () => "");
  const [chosen, setChosen] = useState<string>("");
  // Date of birth as typed, to show the parent-permission box for runners under 18.
  const [dob, setDob] = useState("");
  const minor = isMinor(dob);
  const pkgId =
    chosen || (packages.some((p) => p.id === fromUrl) ? fromUrl : "");
  const pkg = packages.find((p) => p.id === pkgId);
  const [chapter, setChapter] = useState<"" | "virtual" | "official">("");
  // The phone pay bar hides while the summary (with its own Pay button) is on screen.
  const summaryRef = useRef<HTMLElement>(null);
  const [summaryInView, setSummaryInView] = useState(false);
  useEffect(() => {
    const el = summaryRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setSummaryInView(e.isIntersecting), { rootMargin: "0px 0px -30% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const runFromUrl = useSyncExternalStore(subscribe, readRun, () => "" as const);
  const activeChapter = chapter || pkg?.chapter || runFromUrl || "";
  // Analytics (developer guide 3.6): what the visitor picks.
  useEffect(() => {
    track("view_pricing", { page: "/book/details" });
  }, []);
  useEffect(() => {
    if (activeChapter) track("select_run_type", { run_type: activeChapter === "virtual" ? "virtual" : "race_day" });
  }, [activeChapter]);
  useEffect(() => {
    if (!pkg || pkg.hidden) return;
    const km = pkg.detail.match(/(\d+) km/)?.[1] ?? pkg.name.match(/(\d+) km/)?.[1];
    if (km) track("select_distance", { distance_km: Number(km), run_type: pkg.chapter === "virtual" ? "virtual" : "race_day" });
    track("select_package", { package_id: pkg.id, package_group: pkg.group, value: pkg.price });
  }, [pkg]);
  // Keep the choice in the address, so a refresh or a shared link opens the same package (developer guide 4.2).
  useEffect(() => {
    if (!pkg || pkg.hidden || window.location.pathname !== "/book/details") return;
    const q = new URLSearchParams(window.location.search);
    if (q.get("order")) return;
    const next = `/book/details?${queryForPkg(pkg)}${window.location.hash}`;
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(window.history.state, "", next);
  }, [pkg]);
  const [done, setDone] = useState<{
    ref: string;
    link: string;
    name: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  // Group booking: runners 2, 3, ... each with their own package; contact details are shared with runner 1.
  const [extras, setExtras] = useState<(ExtraRunner & RunnerExtras)[]>([]);
  // Runner 1's fields from Maya's tracker (shorts, pick-up, health check, workshops, add-on).
  const [mainX, setMainX] = useState<RunnerExtras>({});
  // Seats left per workshop, for the picker (null until loaded, or when the site cannot count them).
  const [seats, setSeats] = useState<Record<string, number> | null>(null);
  // Places left per package group (null until loaded, or when there are no limits to show).
  const [places, setPlaces] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/places")
      .then((r) => r.json())
      .then((d) => {
        if (live && d?.left) setPlaces(d.left);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const leftOf = (p: Pkg): number | null => places?.[trackerPackage(p)] ?? null;
  useEffect(() => {
    let live = true;
    fetch("/api/workshops/seats")
      .then((r) => r.json())
      .then((d) => {
        if (live && d?.seats) setSeats(d.seats);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  // Coupon: what was typed, the applied rule (checked by the server), and a short message.
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<{
    rule: CouponRule;
    text: string;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const setExtra = (i: number, patch: Partial<ExtraRunner & RunnerExtras>) =>
    setExtras((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const returned = useSyncExternalStore(subscribe, readOrder, () => "");
  const [checked, setChecked] = useState("");
  // Our own payment panel, with Cashfree's checkout inside it, so there is always a Close button.
  const [sheet, setSheet] = useState<{ orderId: string; total: number } | null>(
    null,
  );
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const attempt = useRef<{
    id: number;
    orderId: string;
    ref: string;
    get: (k: string) => string;
  } | null>(null);

  // While the panel is open: Escape closes it, the page behind does not scroll, focus starts on Close.
  useEffect(() => {
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current?.click();
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheet]);

  // On load: back from a full-page payment (?order=), or a payment left open before a reload. Confirm it once.
  useEffect(() => {
    if (!ONLINE) return;
    const fromUrl = returned && checked !== returned ? returned : "";
    const orderId = fromUrl || (checked ? "" : recall());
    if (!orderId) return;
    let live = true;
    // An old-style return link (/book/details?order=...) goes straight to the booking page.
    if (fromUrl) {
      window.location.replace(`/booking?order=${encodeURIComponent(fromUrl)}`);
      return;
    }
    verify(orderId).then(({ ok }) => {
      if (!live) return;
      setChecked(orderId);
      if (ok) {
        forget();
        goToBooking(orderId);
      }
      // A remembered payment that is not paid stays quiet: the runner simply has the form again.
    });
    return () => {
      live = false;
    };
  }, [returned, checked]);

  // Back after a failed payment ("Try again"): put the saved details back into the empty fields.
  useEffect(() => {
    if (!pkgId) return;
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
      if (!draft) return;
      const same = draft.pkg === pkgId;
      for (const k of DRAFT_FIELDS) {
        const el = document.querySelector<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >(`form [name="${k}"]`);
        if (el && !el.value && draft.fields?.[k]) el.value = draft.fields[k];
      }
      if (typeof draft.fields?.dob === "string") queueMicrotask(() => setDob(draft.fields.dob));
      if (same && draft.mainX && typeof draft.mainX === "object")
        queueMicrotask(() =>
          setMainX((m) => (Object.keys(m).length ? m : draft.mainX)),
        );
      if (typeof draft.coupon === "string" && draft.coupon)
        queueMicrotask(() => setCouponCode((c) => c || draft.coupon));
      if (same && Array.isArray(draft.extras) && draft.extras.length)
        queueMicrotask(() =>
          setExtras((xs) =>
            xs.length ? xs : draft.extras.slice(0, MAX_RUNNERS - 1),
          ),
        );
    } catch {}
  }, [pkgId]);

  // Back to this page, kept whole by the browser. After paying, the booking page has forgotten the saved
  // details, so load it again, empty, for the next booking. Without paying, the Pay button works again.
  const paying = useRef(false);
  useEffect(() => {
    const shown = (e: PageTransitionEvent) => {
      if (!e.persisted || !paying.current) return;
      try {
        if (!sessionStorage.getItem(DRAFT)) return window.location.reload();
      } catch {}
      setBusy(false);
      // Paid, but came back before the booking page opened: show the booking, so nobody pays twice.
      const orderId = recall();
      if (orderId)
        verify(orderId, 1).then(({ ok }) => {
          if (!ok) return;
          forget();
          goToBooking(orderId);
        });
    };
    window.addEventListener("pageshow", shown);
    return () => window.removeEventListener("pageshow", shown);
  }, []);

  // Hidden packages (the ₹1 payment test) appear only when chosen through their link.
  const list = packages.filter((p) => p.chapter === activeChapter && (!p.hidden || p.id === pkgId));
  const groups = [...new Set(list.map((p) => p.group))].map((g) => ({
    group: g,
    items: list.filter((p) => p.group === g),
  }));

  // Runner 1 plus every extra runner who has chosen a package.
  const runnerList = pkg
    ? [
        { id: pkg.id, addOn: mainX.addOn ?? 0 },
        ...extras
          .filter((x) => packages.some((p) => p.id === x.pkg))
          .map((x) => ({ id: x.pkg, addOn: x.addOn ?? 0 })),
      ]
    : [];
  const pkgIds = runnerList.map((x) => x.id);
  const priced = groupPrice(
    pkgIds,
    coupon?.rule,
    runnerList.map((x) => x.addOn),
  );
  const addOnTotal = priced?.addOns ?? 0;
  // Black Stallion VIP is by application (Maya's tracker): no instant payment, the team calls back.
  const application = pkgIds.some((id) => {
    const p = priceOf(id)?.pkg;
    return p ? needs(p).application : false;
  });
  const subtotal = priced?.price ?? 0;
  const discount = priced?.discount ?? 0;
  const gst = priced?.gst ?? 0;
  const total = priced?.total ?? 0;
  const runnerCount = 1 + extras.length;
  // Free workshops not chosen yet; they are asked for at web check-in.
  const workshopsDue = pkg ? picksRequired(pkg, mainX.addOn) - (mainX.workshops?.length ?? 0) : 0;

  function bookingLines(
    get: (k: string) => string,
    ref: string,
    paymentId?: string,
  ) {
    if (!pkg) return [];
    return [
      paymentId
        ? `Stallion Marathon: PAID booking ${ref} (Cashfree order ${paymentId})`
        : `Stallion Marathon: booking request ${ref}`,
      "",
      `Chapter: ${pkg.chapter === "virtual" ? "Virtual Run (1 to 7 February 2027)" : "Race Day (14 March 2027)"}`,
      `${extras.length ? "Package (runner 1)" : "Package"}: ${pkg.name} (${pkg.detail})`,
      `Price${extras.length ? ` for ${runnerCount} runners` : ""}: ${rupees(subtotal)}${discount ? ` - ${rupees(discount)} coupon ${coupon?.rule.code}` : ""} + GST ${rupees(gst)} = ${rupees(total)}`,
      "",
      `Name: ${get("name")}`,
      ...(pkg.kid && get("guardian") ? [`Parent or guardian: ${get("guardian")}`] : []),
      ...(get("dob") ? [`Date of birth: ${get("dob")}`] : []),
      ...(get("gender") ? [`Gender: ${get("gender")}`] : []),
      `Phone: ${get("phone")}`,
      `Email: ${get("email")}`,
      ...(get("city") ? [`City: ${get("city")}`] : []),
      ...(pkg.tshirt && get("tshirt") ? [`T-shirt: ${get("tshirt")}`] : []),
      ...(pkg.address && withPin(get) ? [`Delivery address: ${withPin(get)}`] : []),
      ...(get("emergency") ? [`Emergency contact: ${get("emergency")} (${get("emergencyPhone")})`] : []),
      ...(QUICK_BOOKING ? ["Other details: at web check-in"] : []),
      ...(get("organisation")
        ? [`Organisation or team: ${get("organisation")}`]
        : []),
      ...trackerLines(mainX),
      ...(get("gstin") ? [`Company and GSTIN: ${get("gstin")}`] : []),
      ...(get("notes") ? [`Notes: ${get("notes")}`] : []),
      ...(application
        ? [
            "",
            "This is a Black Stallion VIP application: please call back to confirm.",
          ]
        : []),
      ...(extras.length
        ? [
            "",
            `More runners (${extras.length}), sharing the phone, email and emergency contact above:`,
            ...extras.map((x, i) => {
              const p = priceOf(x.pkg)?.pkg;
              const more = trackerLines(x).join(", ");
              return `Runner ${i + 2}: ${x.name}, ${p?.name ?? "?"} (${rupees(p?.price ?? 0)}), born ${x.dob}, ${x.gender}${p?.tshirt ? `, T-shirt ${x.tshirt}` : ""}${p?.address ? `, address: ${x.address || "same as runner 1"}` : ""}${more ? `, ${more}` : ""}`;
            }),
          ]
        : []),
      "",
      "Accepted the participant waiver, terms and refund policy.",
      ...(isMinor(get("dob")) ? [`${parentConsentNote}.`] : []),
    ];
  }

  async function applyCoupon() {
    const code = couponCode.trim();
    if (!code || !pkg) return;
    setCouponBusy(true);
    setCouponMsg("");
    try {
      const res = await fetch("/api/coupons/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, pkgs: pkgIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok && data.rule) {
        setCoupon({ rule: data.rule, text: data.text });
        setCouponCode(data.rule.code);
      } else {
        setCoupon(null);
        setCouponMsg(
          data.error ?? "That code could not be checked. Please try again.",
        );
      }
    } catch {
      setCouponMsg("That code could not be checked. Please try again.");
    }
    setCouponBusy(false);
  }

  async function payOnline(get: (k: string) => string, ref: string) {
    if (!pkg) return;
    setBusy(true);
    setError("");
    const fields = Object.fromEntries(DRAFT_FIELDS.map((k) => [k, get(k)]));
    try {
      sessionStorage.setItem(
        DRAFT,
        JSON.stringify({
          pkg: pkg.id,
          fields,
          extras,
          mainX,
          coupon: coupon?.rule.code ?? "",
        }),
      );
      paying.current = true;
    } catch {}
    try {
      const res = await fetch("/api/payments/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pkg: pkg.id,
          ref,
          ...fields,
          address: withPin(get),
          ...mainX,
          extras,
          coupon: discount ? coupon?.rule.code : "",
          parentConsent: get("parentConsent"),
          consent: get("consent"),
          quick: QUICK_BOOKING,
          website: get("website"),
        }),
      });
      const order = await res.json();
      if (!res.ok)
        throw new Error(order.error ?? "Could not start the payment.");
      if (!(await loadCheckout()) || !window.Cashfree)
        throw new Error(
          "The payment window could not load. Check your connection and try again.",
        );
      remember(order.orderId);
      // Pay on Cashfree's own page. Inside our page, net banking and card OTP pages need a pop-up
      // window that browsers often block; on Cashfree's page every method works, and Cashfree
      // brings the runner back to /booking?order=… to see the result.
      if (window.location.protocol === "https:") {
        const left = await window
          .Cashfree({ mode: order.mode === "production" ? "production" : MODE })
          .checkout({ paymentSessionId: order.sessionId, redirectTarget: "_self" });
        if (left?.error)
          throw new Error("The payment page could not open. Please try again.");
        return;
      }
      // Test machine (http): Cashfree cannot return to it, so keep the checkout inside the page.
      const id = (attempt.current?.id ?? 0) + 1;
      attempt.current = { id, orderId: order.orderId, ref, get };
      setSheet({ orderId: order.orderId, total });
      // Check with Cashfree every few seconds while the panel is open, so a finished payment is caught
      // even if the checkout never reports back (for example after a bank's popup page).
      const poll = window.setInterval(async () => {
        if (attempt.current?.id !== id) return window.clearInterval(poll);
        const { ok } = await verify(order.orderId, 1);
        if (!ok || attempt.current?.id !== id) return;
        window.clearInterval(poll);
        attempt.current = { ...attempt.current, id: id + 1 };
        setSheet(null);
        settle(order.orderId, ref, get, 1);
      }, 5000);
      // Wait for the panel to be on the page, then put Cashfree's checkout inside it.
      let target: HTMLDivElement | null = null;
      for (let i = 0; i < 50 && !target; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        target = sheetRef.current;
      }
      if (!target)
        throw new Error("The payment window could not open. Please try again.");
      const result = await window
        .Cashfree({ mode: order.mode === "production" ? "production" : MODE })
        .checkout({
          paymentSessionId: order.sessionId,
          redirectTarget: target,
          // Inline checkout is drawn at a fixed size, so give it the panel's own size.
          appearance: {
            width: `${target.clientWidth}px`,
            height: `${target.clientHeight}px`,
          },
        });
      window.clearInterval(poll);
      if (attempt.current?.id !== id) return; // closed, or already confirmed by the check above
      // Some in-app browsers leave the page for payment; the return is handled on load (?order=).
      if (result.redirect) return;
      setSheet(null);
      const attempted = Boolean(result.paymentDetails);
      await settle(
        order.orderId,
        ref,
        get,
        attempted ? 30 : 1,
        attempted ? undefined : result.error?.message,
        attempted,
      );
    } catch (err) {
      setSheet(null);
      setBusy(false);
      setError(
        err instanceof Error ? err.message : "Could not start the payment.",
      );
    }
  }

  /**
   * After the checkout: a payment that went through, or any payment attempt (failed or still processing),
   * goes to the booking status page. Closing the panel without paying keeps the runner on the form.
   */
  async function settle(
    orderId: string,
    ref: string,
    get: (k: string) => string,
    tries: number,
    reason?: string,
    attempted = false,
  ) {
    if (!pkg) return;
    setConfirming(true);
    const { ok, data } = await verify(orderId, tries);
    if (ok || attempted || data.attempted) {
      if (ok) forget();
      goToBooking(orderId);
      return;
    }
    setConfirming(false);
    setBusy(false);
    setError(notCompleted(reason));
  }

  /** Our Close button: drop the panel, then check whether a payment went through before it was closed. */
  function closeSheet() {
    const a = attempt.current;
    attempt.current = a ? { ...a, id: a.id + 1 } : null;
    setSheet(null);
    if (a) settle(a.orderId, a.ref, a.get, 1);
    else setBusy(false);
  }

  // Fields the browser refused on the last Pay or Send press, gathered into one message we show ourselves:
  // the browser's own bubble does not appear in every browser (some in-app and phone browsers hide it).
  const invalid = useRef<string[]>([]);
  function onInvalid(e: FormEvent<HTMLFormElement>) {
    const el = e.target as HTMLInputElement;
    const name =
      el.name === "consent"
        ? "tick the waiver box"
        : el.name === "parentConsent"
          ? "tick the parent or guardian permission box"
        : el.name === "chapter" || el.name === "package"
          ? "choose a package"
          : (el.labels?.[0]?.textContent ?? el.name)
              .replace(" (optional)", "")
              .trim() +
            (el.validity?.patternMismatch && el.title
              ? ` (${el.title[0].toLowerCase()}${el.title.slice(1)})`
              : "");
    if (!invalid.current.length)
      setTimeout(() => {
        const list = [...new Set(invalid.current)];
        invalid.current = [];
        setError(
          `Please check ${list.length === 1 ? "this field" : "these fields"}: ${list.join(", ")}.`,
        );
      });
    invalid.current.push(name);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!pkg || busy) return;
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    // Spam trap filled in: a bot, not a runner. Do nothing.
    if (get("website")) return;
    // A workshop that is not open yet (kept from an earlier try): said here, nothing is sent, the details stay.
    const held = [mainX, ...extras].map((x) => heldProblem(x.workshops)).find(Boolean);
    if (held) return setError(held);
    const ref = makeRef();
    const submitter = (e.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    track("begin_checkout", { value: priced?.total, currency: "INR", run_type: pkg.chapter === "virtual" ? "virtual" : "race_day", runners: pkgIds.length, coupon: coupon?.rule.code });
    if (ONLINE && submitter?.value === "pay") {
      payOnline(get, ref);
      return;
    }
    setError("");
    // Keep a record for the team's admin list; the WhatsApp message is still the request itself.
    fetch("/api/bookings/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pkg: pkg.id,
        ref,
        ...Object.fromEntries(DRAFT_FIELDS.map((k) => [k, get(k)])),
        address: withPin(get),
        ...mainX,
        extras,
        coupon: discount ? coupon?.rule.code : "",
        parentConsent: get("parentConsent"),
        consent: get("consent"),
        quick: QUICK_BOOKING,
        website: get("website"),
      }),
      keepalive: true,
    }).catch(() => {});
    const link = `https://wa.me/91${site.whatsapp}?text=${encodeURIComponent(bookingLines(get, ref).join("\n"))}`;
    setDone({ ref, link, name: get("name") });
    const tab = window.open(link, "_blank");
    if (tab) tab.opener = null;
  }

  const doneView = done && pkg && (
    <div
      role="status"
      className="flex flex-col gap-5 border-t border-ink/25 pt-8"
    >
      <p className="label m-0 text-gold">Booking request {done.ref}</p>
      <p className="display m-0 text-[clamp(30px,2.62vw,50px)] leading-[1.05]">
        Almost there, {done.name.split(" ")[0] || "runner"}.
      </p>
      <p className="m-0 max-w-2xl text-lg leading-[1.45] text-ink/80">
        Your booking for{" "}
        <strong>{extras.length ? `${runnerCount} runners` : pkg.name}</strong> (
        {rupees(total)} with GST) is ready in WhatsApp: press send there to
        finish. Our team will reply with a secure payment link. Your place is
        confirmed once payment is received.
      </p>
      <p className="m-0 flex flex-wrap gap-x-6 gap-y-2 text-base">
        <a
          href={done.link}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
        >
          Open WhatsApp again
        </a>
        <a
          href={`mailto:${site.email}?subject=${encodeURIComponent(`Booking request ${done.ref}`)}`}
          className="underline underline-offset-4"
        >
          Or email {site.email}
        </a>
        <button
          type="button"
          onClick={() => setDone(null)}
          className="cursor-pointer border-0 bg-transparent p-0 text-base text-ink underline underline-offset-4"
        >
          Edit the booking
        </button>
      </p>
    </div>
  );

  return (
    <>
      {doneView}
      {sheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Secure payment"
          className="fixed inset-0 z-[200] flex items-stretch justify-center bg-[#1e1146]/75 sm:items-center sm:p-6"
        >
          <div className="flex h-full w-full flex-col bg-white sm:h-[min(800px,94vh)] sm:max-w-[600px] sm:shadow-2xl">
            <div className="flex items-center justify-between gap-3 bg-[#3b1f8e] px-4 py-3 text-[#f8f3fe]">
              <p className="m-0 text-sm leading-tight">
                <span className="label text-[#f2b705]">Secure payment</span>
                <span className="block text-base font-semibold">
                  {rupees(sheet.total)} · Stallion Marathon
                </span>
              </p>
              <button
                ref={closeRef}
                type="button"
                onClick={closeSheet}
                className="label shrink-0 cursor-pointer border border-[#f8f3fe]/60 bg-transparent px-4 py-2 text-[0.8rem] text-[#f8f3fe] transition-colors hover:bg-[#f8f3fe] hover:text-[#1e1146]"
              >
                Close ✕
              </button>
            </div>
            <div ref={sheetRef} className="min-h-0 flex-1 overflow-hidden" />
          </div>
        </div>
      )}
      <form
        data-clarity-mask="true"
        onSubmit={onSubmit}
        onInvalidCapture={onInvalid}
        aria-label="Book your place"
        className={`${doneView ? "hidden" : "grid"} gap-12 lg:grid-cols-12 lg:gap-x-6`}
      >
        {/* Spam trap: hidden from people and screen readers; bots that fill every field fill this one too. */}
        <div
          aria-hidden="true"
          className="absolute -left-[9999px] h-px w-px overflow-hidden"
        >
          <label htmlFor="website">Leave this empty</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            defaultValue=""
          />
        </div>
        <div className="flex min-w-0 flex-col gap-12 lg:col-span-8">
          {pkg && (
            <div className="flex items-start justify-between gap-x-6 border-2 border-[#3b1f8e] bg-white p-4 text-[#1e1146] sm:p-5">
              <div className="min-w-0">
                <h2 className="m-0 text-[clamp(22px,1.7vw,30px)] font-bold leading-tight">{fullName(pkg)}</h2>
                <p className="m-0 mt-1 text-base leading-snug">
                  {pkg.chapter === "virtual" ? "1 to 7 February 2027 · anywhere in India" : "Race Day, 14 March 2027 · Gachibowli Stadium"}
                </p>
                <Link href="/categories#packages" className="mt-1 inline-flex min-h-11 items-center text-base font-semibold underline underline-offset-4">
                  Change package
                </Link>
              </div>
              <p className="m-0 shrink-0 text-right">
                <span className="block text-[clamp(26px,2vw,36px)] font-extrabold leading-none tabular-nums">{rupees(pkg.price)}</span>
                <span className="text-sm">+ GST</span>
              </p>
            </div>
          )}
          {!pkg && (
          <Step n={1} title="Which run do you want to book?">
            <div
              role="radiogroup"
              aria-label="Chapter"
              className="grid gap-3 sm:grid-cols-2"
            >
              {(
                [
                  [
                    "virtual",
                    "Virtual Run",
                    `1 to 7 February 2027 · anywhere in India · from ${fromPrice.virtual}`,
                  ],
                  [
                    "official",
                    "Race Day",
                    `14 March 2027 · Gachibowli Stadium · from ${fromPrice.kids}`,
                  ],
                ] as const
              ).map(([id, title, line]) => {
                const on = activeChapter === id;
                return (
                  // Maya (5 December 2026): bigger, with a clear "click here", so nobody is unsure what to do.
                  <label
                    key={id}
                    className={`group flex cursor-pointer flex-col gap-3 border-2 p-6 transition-colors sm:p-8 ${on ? "border-[#3b1f8e] bg-[#3b1f8e] text-[#f8f3fe]" : "border-[#3b1f8e]/40 bg-navy text-ink hover:border-[#3b1f8e] hover:bg-navy-800"}`}
                  >
                    <input
                      type="radio"
                      name="chapter"
                      value={id}
                      checked={on}
                      required
                      onChange={() => {
                        setChapter(id);
                        if (activeChapter !== id) setExtras([]);
                        if (activeChapter !== id) setMainX({});
                      }}
                      className="sr-only"
                    />
                    <span className="display text-[clamp(40px,3.6vw,64px)] leading-none tracking-[-0.02em]">
                      {title}
                    </span>
                    <span
                      className={`text-base leading-snug sm:text-lg ${on ? "text-[#f8f3fe]/85" : "text-ink/75"}`}
                    >
                      {line}
                    </span>
                    <span
                      className={`cta mt-2 flex min-h-12 w-full items-center justify-center px-5 py-3 text-[1.05rem] transition-colors sm:w-fit ${on ? "bg-[#f8f3fe] text-[#3b1f8e]" : "bg-[#c6f432] text-[#1e1146] group-hover:bg-[#3b1f8e] group-hover:text-[#f8f3fe]"}`}
                    >
                      {on ? (
                        "✓ Selected"
                      ) : (
                        <>
                          <span className="sm:hidden">Tap here to choose</span>
                          <span className="hidden sm:inline">Click here to choose</span>
                        </>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </Step>
          )}

          {!pkg && activeChapter && (
            <Step
              n={2}
              title={
                activeChapter === "virtual"
                  ? "Choose your distance"
                  : "Choose your package"
              }
            >
              <p className="m-0 mb-6 text-lg text-ink/80">
                {activeChapter === "virtual" ? (
                  <>
                    <span className="sm:hidden">Tap</span>
                    <span className="hidden sm:inline">Click</span> the distance you want. The price is shown on each one
                    (GST is added at checkout).
                  </>
                ) : (
                  "Pick a category, then choose your distance from its list. Or choose a Signature package below. GST is added at checkout."
                )}
              </p>
              <div className="flex flex-col gap-8">
                {groups.map((g) =>
                  // Maya (7 December 2026): Kids, Basic, Standard and Premium as one box each,
                  // the category on the left and a dropdown of distances on the right.
                  // Signature stays as three cards.
                  activeChapter === "official" && DROPDOWN_GROUPS[g.group] ? (
                    <CategoryPicker
                      key={g.group}
                      title={DROPDOWN_GROUPS[g.group].title}
                      detail={DROPDOWN_GROUPS[g.group].detail}
                      items={g.items}
                      chosenId={pkgId}
                      left={g.items[0] ? leftOf(g.items[0]) : null}
                      // Developer guide 4.4: Premium is badged "Best value".
                      badge={g.group === "Premium" ? "Best value" : undefined}
                      onChoose={(id) => {
                        setChosen(id);
                        setMainX({});
                      }}
                    />
                  ) : (
                  <div key={g.group}>
                    {activeChapter === "official" && (
                      <p className="label m-0 mb-3 text-gold">{g.group}</p>
                    )}
                    <div
                      role="radiogroup"
                      aria-label={g.group}
                      className="grid gap-px bg-ink/20 p-px sm:grid-cols-2 xl:grid-cols-3"
                    >
                      {g.items.map((p) => {
                        const on = pkgId === p.id;
                        const left = leftOf(p);
                        const soldOut = left === 0;
                        // Signature packages always show their places left; others once they run low.
                        const showLeft = left != null && !soldOut && (p.group === "Signature" || left <= showPlacesLeftBelow);
                        return (
                          <label
                            key={p.id}
                            className={`flex items-start justify-between gap-4 p-4 transition-colors ${soldOut ? "cursor-not-allowed bg-navy opacity-55" : on ? "cursor-pointer bg-[#f2b705] text-[#1e1146]" : "cursor-pointer bg-navy hover:bg-navy-800"}`}
                          >
                            <input
                              type="radio"
                              name="package"
                              value={p.id}
                              checked={on}
                              disabled={soldOut}
                              required={!pkgId}
                              onChange={() => {
                                setChosen(p.id);
                                setMainX({});
                              }}
                              className="sr-only"
                            />
                            {/* Plain words first (Maya, 5 December 2026): the distance or "Kids run",
                                then the package's own name, so a new runner knows what they're choosing. */}
                            <span className="flex flex-col gap-1">
                              <span className="text-lg font-bold leading-tight">
                                {on && <span aria-hidden>✓ </span>}
                                {plainName(p)}
                              </span>
                              <span
                                className={`text-sm leading-snug ${on ? "text-[#1e1146]/80" : "text-ink/65"}`}
                              >
                                {plainDetail(p)}
                              </span>
                              {soldOut ? (
                                <span className="mt-1 w-fit bg-[#b42318] px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">Sold out</span>
                              ) : showLeft ? (
                                <span className={`text-sm font-bold ${on ? "text-[#1e1146]" : "text-[#b42318]"}`}>
                                  {left} {left === 1 ? "place" : "places"} left
                                </span>
                              ) : null}
                            </span>
                            <span className="flex shrink-0 flex-col items-end">
                              <span className="text-[1.6rem] font-extrabold leading-none tabular-nums">
                                {rupees(p.price)}
                              </span>
                              <span className="mt-1 text-xs opacity-70">+ GST</span>
                            </span>
                          </label>
                        );
                      })}
                      {g.group === "Virtual Run" && (
                        // Developer guide 4.2: the empty cell becomes a way into the quiz.
                        <a
                          href="/categories#pick-my-run"
                          className="flex flex-col justify-center gap-1 bg-navy p-4 text-ink no-underline transition-colors hover:bg-navy-800"
                        >
                          <span className="text-lg font-bold leading-tight">Not sure?</span>
                          <span className="text-sm text-ink/70 underline underline-offset-4">Help me pick, in 30 seconds</span>
                        </a>
                      )}
                    </div>
                  </div>
                  ),
                )}
              </div>
            </Step>
          )}

          {pkg && (
            <Step n={pkg ? 0 : 2} title={QUICK_BOOKING ? "Your details" : "Runner details"}>
              <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
                <Field
                  id="name"
                  label={
                    pkg.kid
                      ? "Child's full name"
                      : QUICK_BOOKING
                        ? "Full name"
                        : pkg.chapter === "virtual"
                          ? "Full name (as it should print on the certificate)"
                          : "Full name (as it should print on the bib)"
                  }
                  wide
                >
                  <input
                    id="name"
                    name="name"
                    required
                    maxLength={120}
                    autoComplete={pkg.kid ? "off" : "name"}
                    className={input}
                  />
                </Field>
                {!QUICK_BOOKING && (
                  <>
                {pkg.kid && (
                  <Field
                    id="guardian"
                    label="Parent or guardian's full name"
                    wide
                  >
                    <input
                      id="guardian"
                      name="guardian"
                      required
                      maxLength={120}
                      autoComplete="name"
                      className={input}
                    />
                  </Field>
                )}
                <Field id="dob" label="Date of birth">
                  <input
                    id="dob"
                    name="dob"
                    type="date"
                    required
                    min="1920-01-01"
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setDob(e.target.value)}
                    className={input}
                  />
                </Field>
                <Field id="gender" label="Gender">
                  <select
                    id="gender"
                    name="gender"
                    required
                    defaultValue=""
                    className={input}
                  >
                    <option value="" disabled>
                      Choose one
                    </option>
                    {GENDERS.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </Field>
                  </>
                )}
                <Field
                  id="phone"
                  label={
                    pkg.kid ? "Parent's phone (WhatsApp)" : "Phone (WhatsApp)"
                  }
                >
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    required
                    pattern="(\+?91[ \-]?)?[6-9][0-9]{4}[ \-]?[0-9]{5}"
                    title="A 10-digit mobile number, such as 98765 43210"
                    autoComplete="tel"
                    className={input}
                  />
                </Field>
                <Field id="email" label={pkg.kid ? "Parent's email" : "Email"}>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required
                    maxLength={150}
                    autoComplete="email"
                    className={input}
                  />
                </Field>
                {QUICK_BOOKING && (
                  <>
                    {pkg.tshirt && (
                      <Field id="tshirt" label={pkg.kid ? "Child's T-shirt size" : "T-shirt size"}>
                        <select id="tshirt" name="tshirt" required defaultValue="" className={input}>
                          <option value="" disabled>
                            Choose a size
                          </option>
                          {(pkg.kid ? KID_SIZES : ADULT_SIZES).map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </Field>
                    )}
                    <WorkshopPicker pkg={pkg} value={mainX} onChange={(patch) => { setError(""); setMainX((m) => ({ ...m, ...patch })); }} seats={seats} />
                    <p className="m-0 border-l-4 border-[#f2b705] bg-[#3b1f8e]/[0.06] px-4 py-3 text-base leading-[1.45] sm:col-span-2">
                      That&rsquo;s all for now. We&rsquo;ll need the rest of your details at web check-in
                      {pkg.kid ? " (your child's date of birth and an emergency contact)" : " (date of birth, emergency contact"}
                      {pkg.kid ? "" : pkg.address ? ", delivery address" : ""}
                      {pkg.kid || workshopsDue < 1 ? "" : workshopsDue > 1 ? ` and your ${workshopsDue} free workshops` : " and your free workshop"}
                      {pkg.kid ? "" : ")"}. It takes about 2 minutes.
                    </p>
                  </>
                )}
                {!QUICK_BOOKING && (
                  <>
                <Field id="city" label="City">
                  <input
                    id="city"
                    name="city"
                    required
                    maxLength={80}
                    autoComplete="address-level2"
                    className={input}
                  />
                </Field>
                {pkg.tshirt && (
                  <Field id="tshirt" label="T-shirt size">
                    <select
                      id="tshirt"
                      name="tshirt"
                      required
                      defaultValue=""
                      className={input}
                    >
                      <option value="" disabled>
                        Choose a size
                      </option>
                      {(pkg.kid ? KID_SIZES : ADULT_SIZES).map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                )}
                {pkg.address && (
                  <Field
                    id="address"
                    label={
                      pkg.chapter === "virtual"
                        ? "Delivery address for your medal and goodie bag"
                        : "Delivery address for your BIB"
                    }
                    wide
                  >
                    <textarea
                      id="address"
                      name="address"
                      required
                      rows={3}
                      maxLength={400}
                      autoComplete="street-address"
                      className={input}
                    />
                  </Field>
                )}
                {pkg.address && (
                  <Field id="pin" label="PIN code">
                    <input
                      id="pin"
                      name="pin"
                      required
                      inputMode="numeric"
                      pattern="[1-9][0-9]{5}"
                      maxLength={6}
                      title="Your 6-digit PIN code, such as 500032"
                      autoComplete="postal-code"
                      className={input}
                    />
                  </Field>
                )}
                <TrackerFields
                  pkg={pkg}
                  value={mainX}
                  onChange={(patch) => setMainX((m) => ({ ...m, ...patch }))}
                  seats={seats}
                  inputClass={input}
                />
                <Field id="emergency" label="Emergency contact name">
                  <input
                    id="emergency"
                    name="emergency"
                    required
                    maxLength={120}
                    className={input}
                  />
                </Field>
                <Field id="emergencyPhone" label="Emergency contact phone">
                  <input
                    id="emergencyPhone"
                    name="emergencyPhone"
                    type="tel"
                    inputMode="tel"
                    required
                    pattern="[0-9+ \(\)\-]{8,18}"
                    title="A phone number, digits only"
                    className={input}
                  />
                </Field>
                <Field
                  id="organisation"
                  label="School, college or running group"
                  optional
                  wide
                >
                  <input
                    id="organisation"
                    name="organisation"
                    maxLength={120}
                    autoComplete="organization"
                    className={input}
                  />
                </Field>
                <Field
                  id="gstin"
                  label="Company name and GSTIN, for a tax invoice"
                  optional
                  wide
                >
                  <input
                    id="gstin"
                    name="gstin"
                    maxLength={120}
                    className={input}
                  />
                </Field>
                <Field id="notes" label="Anything else" optional wide>
                  <textarea
                    id="notes"
                    name="notes"
                    rows={2}
                    maxLength={400}
                    className={input}
                  />
                </Field>
                  </>
                )}
              </div>
            </Step>
          )}

          {pkg && GROUP_BOOKING && (
            <Step n={pkg ? 0 : 3} title="More runners">
              <div className="flex flex-col gap-6">
                <p className="m-0 text-base leading-[1.45] text-ink/70">
                  Booking for family, friends or your team? Add each runner here
                  and pay once. They share the phone, email, city and emergency
                  contact above. Up to {MAX_RUNNERS} runners per booking.
                </p>
                {extras.map((x, i) => {
                  const n = i + 2;
                  const xp = priceOf(x.pkg)?.pkg;
                  return (
                    <div
                      key={i}
                      className="flex flex-col gap-5 border border-ink/20 p-5"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <p className="label m-0 text-gold">Runner {n}</p>
                        <button
                          type="button"
                          onClick={() =>
                            setExtras((xs) => xs.filter((_, j) => j !== i))
                          }
                          className="cursor-pointer border-0 bg-transparent p-0 text-sm text-ink underline underline-offset-4"
                        >
                          Remove runner {n}
                        </button>
                      </div>
                      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                        <Field
                          id={`x${n}-pkg`}
                          label={`Runner ${n}: package`}
                          wide
                        >
                          <select
                            id={`x${n}-pkg`}
                            required
                            value={x.pkg}
                            onChange={(e) =>
                              setExtra(i, {
                                pkg: e.target.value,
                                tshirt: "",
                                distance: "",
                                shorts: "",
                                pickup: "",
                                health: "",
                                workshops: [],
                                addOn: 0,
                              })
                            }
                            className={input}
                          >
                            <option value="" disabled>
                              Choose a package
                            </option>
                            {list.map((p) => (
                              <option key={p.id} value={p.id} disabled={leftOf(p) === 0}>
                                {p.name} · {p.detail} · {rupees(p.price)}
                                {leftOf(p) === 0 ? " · Sold out" : ""}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Field
                          id={`x${n}-name`}
                          label={`Runner ${n}: full name`}
                          wide
                        >
                          <input
                            id={`x${n}-name`}
                            required
                            minLength={2}
                            maxLength={100}
                            value={x.name}
                            onChange={(e) =>
                              setExtra(i, { name: e.target.value })
                            }
                            className={input}
                          />
                        </Field>
                        <Field
                          id={`x${n}-dob`}
                          label={`Runner ${n}: date of birth`}
                        >
                          <input
                            id={`x${n}-dob`}
                            type="date"
                            required
                            value={x.dob}
                            onChange={(e) =>
                              setExtra(i, { dob: e.target.value })
                            }
                            className={input}
                          />
                        </Field>
                        <Field
                          id={`x${n}-gender`}
                          label={`Runner ${n}: gender`}
                        >
                          <select
                            id={`x${n}-gender`}
                            required
                            value={x.gender}
                            onChange={(e) =>
                              setExtra(i, { gender: e.target.value })
                            }
                            className={input}
                          >
                            <option value="" disabled>
                              Choose one
                            </option>
                            {GENDERS.map((g) => (
                              <option key={g}>{g}</option>
                            ))}
                          </select>
                        </Field>
                        {xp?.tshirt && (
                          <Field
                            id={`x${n}-tshirt`}
                            label={`Runner ${n}: T-shirt size`}
                          >
                            <select
                              id={`x${n}-tshirt`}
                              required
                              value={x.tshirt}
                              onChange={(e) =>
                                setExtra(i, { tshirt: e.target.value })
                              }
                              className={input}
                            >
                              <option value="" disabled>
                                Choose a size
                              </option>
                              {(xp.kid ? KID_SIZES : ADULT_SIZES).map((sz) => (
                                <option key={sz}>{sz}</option>
                              ))}
                            </select>
                          </Field>
                        )}
                        {xp?.address && (
                          <Field
                            id={`x${n}-address`}
                            label={`Runner ${n}: delivery address`}
                            optional={pkg.address}
                            wide
                          >
                            <textarea
                              id={`x${n}-address`}
                              rows={2}
                              maxLength={400}
                              // Runner 1 has an address only when their own package delivers; otherwise this runner needs their own.
                              required={!pkg.address}
                              placeholder={
                                pkg.address
                                  ? "Leave empty to use runner 1's address"
                                  : "House, street, city and 6-digit PIN code"
                              }
                              value={x.address}
                              onChange={(e) =>
                                setExtra(i, { address: e.target.value })
                              }
                              className={input}
                            />
                          </Field>
                        )}
                        {xp?.kid && (
                          <p className="m-0 text-sm text-ink/60 sm:col-span-2">
                            For a child, the person booking is their parent or
                            guardian.
                          </p>
                        )}
                        {xp && (
                          <TrackerFields
                            pkg={xp}
                            value={x}
                            onChange={(patch) => setExtra(i, patch)}
                            seats={seats}
                            prefix={`Runner ${n}: `}
                            idPrefix={`x${n}-`}
                            inputClass={input}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
                {runnerCount < MAX_RUNNERS && (
                  <button
                    type="button"
                    onClick={() =>
                      setExtras((xs) => [
                        ...xs,
                        {
                          pkg: pkg.id,
                          name: "",
                          dob: "",
                          gender: "",
                          tshirt: "",
                          address: "",
                        },
                      ])
                    }
                    className="label w-fit cursor-pointer border border-ink/40 bg-transparent px-6 py-4 text-[0.8rem] text-ink transition-colors hover:bg-ink hover:text-navy"
                  >
                    + Add another runner
                  </button>
                )}
                {runnerCount < MAX_RUNNERS && activeChapter === "official" && leftOf(packages.find((p) => p.id === "stud-1")!) !== 0 && (
                  // Developer guide 4.2: a quick way to add a child (Stud kids run) to the same booking.
                  <button
                    type="button"
                    onClick={() =>
                      setExtras((xs) => [
                        ...xs,
                        { pkg: "stud-1", name: "", dob: "", gender: "", tshirt: "", address: "" },
                      ])
                    }
                    className="label w-fit cursor-pointer border border-ink/40 bg-transparent px-6 py-4 text-[0.8rem] text-ink transition-colors hover:bg-ink hover:text-navy"
                  >
                    + Add a little one (kids run, under 12)
                  </button>
                )}
              </div>
            </Step>
          )}
        </div>

        {/* Summary, beside the form on wide screens */}
        <aside ref={summaryRef} id="booking-summary" className="min-w-0 lg:col-span-4">
          <div className="flex flex-col gap-5 bg-[#3b1f8e] p-6 text-[#f8f3fe] lg:sticky lg:top-28">
            <p className="label m-0 text-[#f2b705]">Your booking</p>
            {pkg ? (
              <>
                <div>
                  <p className="display m-0 text-[clamp(26px,2.1vw,40px)] leading-[1.05]">
                    {extras.length ? `${runnerCount} runners` : fullName(pkg)}
                  </p>
                  <p className="m-0 mt-1 text-sm text-[#f8f3fe]/75">
                    {pkg.chapter === "virtual"
                      ? "Virtual Run · 1 to 7 February 2027"
                      : "Race Day · 14 March 2027"}
                    {extras.length ? "" : ` · ${pkg.chapter === "virtual" ? pkg.name : plainDetail(pkg)}`}
                  </p>
                </div>
                <dl className="m-0 flex flex-col gap-2 border-t border-[#f8f3fe]/20 pt-4 text-base">
                  {extras.length ? (
                    [pkg, ...extras.map((x) => priceOf(x.pkg)?.pkg)].map(
                      (p, i) => (
                        <div
                          key={i}
                          className="flex justify-between gap-4 text-sm"
                        >
                          <dt className="min-w-0">
                            <span className="text-[#f8f3fe]/60">{i + 1}.</span>{" "}
                            {p?.name ?? "Choose a package"}
                          </dt>
                          <dd className="m-0 tabular-nums">
                            {p ? rupees(p.price) : "-"}
                          </dd>
                        </div>
                      ),
                    )
                  ) : (
                    <div className="flex justify-between gap-4">
                      <dt>Package</dt>
                      <dd className="m-0 tabular-nums">{rupees(pkg.price)}</dd>
                    </div>
                  )}
                  {extras.length > 0 && (
                    <div className="flex justify-between gap-4 border-t border-[#f8f3fe]/20 pt-2">
                      <dt>Packages</dt>
                      <dd className="m-0 tabular-nums">{rupees(subtotal)}</dd>
                    </div>
                  )}
                  {addOnTotal > 0 && (
                    <div className="flex justify-between gap-4">
                      <dt>Extra workshops</dt>
                      <dd className="m-0 tabular-nums">{rupees(addOnTotal)}</dd>
                    </div>
                  )}
                  {discount > 0 && (
                    <div className="flex justify-between gap-4 text-[#f2b705]">
                      <dt>Discount ({coupon?.rule.code})</dt>
                      <dd className="m-0 tabular-nums">- {rupees(discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <dt>GST (18%)</dt>
                    <dd className="m-0 tabular-nums">{rupees(gst)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-[#f8f3fe]/20 pt-2 text-lg font-semibold">
                    <dt>Total</dt>
                    <dd className="m-0 tabular-nums">{rupees(total)}</dd>
                  </div>
                </dl>
                <p className="m-0 text-xs leading-[1.4] text-[#f8f3fe]/65">
                  GST at 18%, or as the government applies. Your invoice shows
                  the final amount.
                </p>
                {COUPONS && (
                  <div className="flex flex-col gap-2 border-t border-[#f8f3fe]/20 pt-4">
                    <label
                      htmlFor="coupon"
                      className="text-sm text-[#f8f3fe]/80"
                    >
                      Coupon code (optional)
                    </label>
                    {coupon ? (
                      <div className="flex items-center justify-between gap-3 bg-[#f8f3fe]/10 px-3 py-2 text-sm">
                        <span>
                          <strong className="font-mono">
                            {coupon.rule.code}
                          </strong>{" "}
                          · {coupon.text}
                          {discount === 0 && (
                            <span className="block text-xs text-[#f8f3fe]/70">
                              Does not apply to the packages chosen now.
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setCoupon(null);
                            setCouponCode("");
                          }}
                          className="cursor-pointer border-0 bg-transparent p-0 text-sm text-[#f8f3fe] underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          id="coupon"
                          value={couponCode}
                          onChange={(e) =>
                            setCouponCode(e.target.value.toUpperCase())
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              applyCoupon();
                            }
                          }}
                          maxLength={24}
                          autoComplete="off"
                          className="w-0 min-w-0 flex-1 border border-[#f8f3fe]/40 bg-transparent px-3 py-2 font-mono text-base uppercase text-[#f8f3fe] placeholder:text-[#f8f3fe]/40"
                          placeholder="CODE"
                        />
                        <button
                          type="button"
                          onClick={applyCoupon}
                          disabled={!couponCode.trim() || couponBusy}
                          className="label cursor-pointer border border-[#f8f3fe]/60 bg-transparent px-4 text-[0.75rem] text-[#f8f3fe] hover:bg-[#f8f3fe] hover:text-[#1e1146] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {couponBusy ? "…" : "Apply"}
                        </button>
                      </div>
                    )}
                    {couponMsg && (
                      <p role="alert" className="m-0 text-sm text-[#ffd6d1]">
                        {couponMsg}
                      </p>
                    )}
                  </div>
                )}
                {pkg && (
                  <>
                    <label className="flex items-start gap-3 text-sm leading-[1.4]">
                      <input
                        type="checkbox"
                        name="consent"
                        required
                        className={tick}
                      />
                      <span>
                        I accept the{" "}
                        <Link
                          href="/waiver"
                          className="underline underline-offset-2"
                        >
                          participant waiver
                        </Link>
                        ,{" "}
                        <Link
                          href="/terms"
                          className="underline underline-offset-2"
                        >
                          terms
                        </Link>{" "}
                        and{" "}
                        <Link
                          href="/refund-policy"
                          className="underline underline-offset-2"
                        >
                          refund policy
                        </Link>
                        . Tickets are non-refundable.
                      </span>
                    </label>
                    {minor && (
                      <label className="flex items-start gap-3 text-sm leading-[1.4]">
                        <input
                          type="checkbox"
                          name="parentConsent"
                          required
                          className={tick}
                        />
                        <span>
                          The runner is under 18, and my parent or guardian has
                          given permission for me to take part.
                        </span>
                      </label>
                    )}
                    {ONLINE && !application && (
                      <button
                        type="submit"
                        value="pay"
                        disabled={busy}
                        className="cta w-full cursor-pointer border-0 bg-[#c6f432] px-6 py-5 text-[1.15rem] text-[#1e1146] transition-colors duration-300 hover:bg-[#f8f3fe] disabled:cursor-wait disabled:opacity-70"
                      >
                        {confirming
                          ? "Confirming your payment…"
                          : busy
                            ? "Opening secure payment…"
                            : `Pay ${rupees(total)} now`}
                      </button>
                    )}
                    {/* Once online payment is on, everyone pays online; the WhatsApp request stays only for
                        VIP applications, or while payments are off (the live site until the live keys are in). */}
                    {(!ONLINE || application) && (
                    <button
                      type="submit"
                      value="whatsapp"
                      disabled={busy}
                      className={`cta w-full cursor-pointer px-6 py-5 text-[1.05rem] transition-colors duration-300 disabled:opacity-60 ${
                        ONLINE && !application
                          ? "border border-[#f8f3fe]/50 bg-transparent text-[#f8f3fe] hover:bg-[#f8f3fe] hover:text-[#1e1146]"
                          : "border-0 bg-[#c6f432] text-[#1e1146] hover:bg-[#f8f3fe]"
                      }`}
                    >
                      {application ? "Send VIP application" : "Send booking request"}
                    </button>
                    )}
                    {error && (
                      <p
                        role="alert"
                        className="m-0 bg-[#f8f3fe] px-3 py-2 text-sm leading-[1.4] text-[#8a1c1c]"
                      >
                        {error}
                      </p>
                    )}
                    <p className="m-0 text-xs leading-[1.4] text-[#f8f3fe]/65">
                      {application
                        ? "Black Stallion VIP is by application (20 to 30 places). This sends your application on WhatsApp, and our team calls you back to confirm."
                        : ONLINE
                          ? "Secure payment by Cashfree: UPI, cards, net banking and wallets."
                          : "This opens WhatsApp with your booking filled in. Our team replies with a secure payment link."}
                    </p>
                  </>
                )}
              </>
            ) : (
              <>
                {error && (
                  <p
                    role="alert"
                    className="m-0 bg-[#f8f3fe] px-3 py-2 text-sm leading-[1.4] text-[#8a1c1c]"
                  >
                    {error}
                  </p>
                )}
                <p className="m-0 text-base leading-[1.45] text-[#f8f3fe]/80">
                  Choose your run and a{" "}
                  {activeChapter === "virtual" ? "distance" : "package"} to see
                  the price with GST.
                </p>
              </>
            )}
          </div>
        </aside>

        {/* Phones (developer guide 4.2): the total and Pay stay at the bottom of the screen until the summary itself is in view. */}
        {pkg && !summaryInView && (
          <>
            <div aria-hidden className="h-[76px] lg:hidden" />
            <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-[#f2b705]/40 bg-[#1e1146]/95 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 text-[#f8f3fe] backdrop-blur lg:hidden">
              <div className="min-w-0 flex-1 leading-tight">
                <p className="m-0 truncate text-sm text-[#f8f3fe]/85">{fullName(pkg)} · with GST</p>
                <p className="m-0 text-xl font-bold tabular-nums">{rupees(total)}</p>
              </div>
              {ONLINE && !application ? (
                <button
                  type="submit"
                  value="pay"
                  disabled={busy}
                  className="cta min-h-12 cursor-pointer border-0 bg-[#c6f432] px-6 text-[1.05rem] text-[#1e1146] active:bg-[#f8f3fe] disabled:cursor-wait disabled:opacity-70"
                >
                  {busy ? "Opening…" : "Pay"}
                </button>
              ) : (
                <a
                  href="#booking-summary"
                  className="cta flex min-h-12 items-center bg-[#c6f432] px-6 text-[1.05rem] text-[#1e1146] no-underline active:bg-[#f8f3fe]"
                >
                  Review
                </a>
              )}
            </div>
          </>
        )}
      </form>
    </>
  );
}

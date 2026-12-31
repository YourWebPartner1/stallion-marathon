import { needsSlot, publicWorkshops, seatPrice, sessionsFor, slotted, slotTimes } from "@/lib/book-slots";
import { cashfree, cashfreeKeys, type CashfreeOrder } from "@/lib/cashfree";
import { site } from "@/lib/content";
import { reportError } from "@/lib/monitor";
import { allow, clientIp, tooMany } from "@/lib/rate-limit";
import { newSeatOrder, seatsProblem } from "@/lib/seats";
import { groupsAvailable, saveSeat } from "@/lib/store";

const EXPIRY_MINUTES = 30;
const bad = (error: string, status = 400) => Response.json({ error }, { status });

/**
 * Starts a payment for workshop seats (Maya, 30 December 2026: pay online for workshops too).
 * The amount is worked out here, never taken from the browser.
 */
export async function POST(request: Request) {
  const keys = cashfreeKeys();
  if (!keys) return bad("Online payment is not set up yet.", 503);
  const from = request.headers.get("origin") ?? "";
  if (from !== new URL(request.url).origin && from !== new URL(site.url).origin) return bad("Invalid request.", 403);
  if (!allow(`order:${clientIp(request)}`, 8, 10 * 60_000)) return tooMany(600);
  if (Number(request.headers.get("content-length") ?? 0) > 20_000) return bad("Invalid request.", 413);

  let body: Record<string, unknown> | null;
  try {
    body = await request.json();
  } catch {
    return bad("Invalid request.");
  }
  if (!body || typeof body !== "object" || String(body.website ?? "").trim()) return bad("Invalid request.");
  // Paid orders must be kept somewhere safe; without the database, no payment is taken.
  if (!groupsAvailable()) return bad("Online payment is not available just yet. Please message us on WhatsApp.", 503);

  const text = (k: string, max = 120) => String(body[k] ?? "").trim().slice(0, max);
  const chosen: unknown[] = Array.isArray(body.workshops) ? body.workshops : [];
  const workshops = publicWorkshops.list.filter((w) => chosen.includes(w));
  const people = Number(body.people);
  const phone = text("phone", 20).replace(/\D/g, "").slice(-10);
  if (!workshops.length || workshops.length !== chosen.length) return bad("Please choose at least one workshop.");
  // The February workshops have days and times to choose from; Butterflies and Us has times.
  if (needsSlot(workshops) && !publicWorkshops.febDays.includes(text("day"))) return bad("Please choose a day.");
  if (needsSlot(workshops) && !publicWorkshops.febSlots.includes(text("time"))) return bad("Please choose a time.");
  if (workshops.includes(slotted.title) && !slotTimes.includes(text("slot"))) return bad(`Please choose a time for ${slotted.title}.`);
  if (!Number.isInteger(people) || people < 1 || people > publicWorkshops.peopleMax) return bad(`Please book for 1 to ${publicWorkshops.peopleMax} people.`);
  if (text("name").length < 2) return bad("Please enter your name.");
  if (phone.length !== 10) return bad("Please enter a 10-digit mobile number.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text("email"))) return bad("Please enter a valid email address.");

  const sessions = sessionsFor(workshops, text("day"), text("time"), text("slot"));
  const cost = seatPrice(workshops.length, people);
  const { ref, orderId } = newSeatOrder();
  const origin = from.startsWith("https://") ? from : "";
  const live = from === new URL(site.url).origin;
  try {
    const problem = await seatsProblem(sessions, people);
    if (problem) return bad(problem, 409);
    await saveSeat({ orderId, ref, status: "started", at: new Date().toISOString(), workshops, day: sessions[0].day, time: sessions[0].time, sessions, people, name: text("name", 100), phone, email: text("email", 100), ...cost });
    const order = await cashfree<CashfreeOrder>("/orders", {
      method: "POST",
      body: {
        order_id: orderId,
        order_amount: cost.total,
        order_currency: "INR",
        customer_details: { customer_id: `c${phone}`, customer_name: text("name", 100).padEnd(3, "."), customer_email: text("email", 100), customer_phone: phone },
        order_meta: origin ? { return_url: `${origin}/booking?order=${orderId}`, ...(live ? { notify_url: `${origin}/api/payments/webhook` } : {}) } : undefined,
        order_expiry_time: new Date(Date.now() + EXPIRY_MINUTES * 60_000).toISOString(),
        order_note: `Stallion Marathon ${ref}: workshops, ${people} people`,
        order_tags: { ref, kind: "workshops", workshops: workshops.join(", ").slice(0, 255), when: [...new Set(sessions.map((s) => `${s.day}, ${s.time}`))].join("; ").slice(0, 255), people: String(people) },
      },
    });
    if (!order.payment_session_id) throw new Error("no payment_session_id");
    console.log(`[payments] workshop order ${orderId} created: ₹${cost.total}`);
    return Response.json({ orderId, sessionId: order.payment_session_id, mode: keys.mode, total: cost.total });
  } catch (err) {
    await reportError({ source: "payments", path: "/api/payments/workshop", message: `Could not start a workshop payment: ${err instanceof Error ? err.message : err}` });
    return bad("Could not start the payment. Please try again, or message us on WhatsApp.", 502);
  }
}

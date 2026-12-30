import { loadPaidBooking, validOrderId } from "@/lib/confirm-booking";
import { reportError } from "@/lib/monitor";
import { CashfreeError } from "@/lib/cashfree";
import { allow, clientIp } from "@/lib/rate-limit";
import { receiptPdf } from "@/lib/receipt";
import { isSeatOrder, seatReceipt, seatStatus } from "@/lib/seats";

/**
 * The PDF receipt for a paid booking: /booking/receipt?order=<order> opens it,
 * adding &download=1 saves it. Made fresh from Cashfree's record each time,
 * and only for orders that are paid.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderId = url.searchParams.get("order") ?? "";
  if (!validOrderId(orderId)) return new Response("Not found", { status: 404 });
  // Each receipt asks Cashfree; 20 a minute per visitor is far more than anyone needs.
  if (!allow(`receipt:${clientIp(request)}`, 20, 60_000)) return new Response("Too many requests. Please wait a minute.", { status: 429, headers: { "Retry-After": "60" } });
  try {
    const s = isSeatOrder(orderId) ? await seatStatus(orderId) : null;
    const seat = s?.state === "paid" ? s.seat : null;
    const booking = s ? null : await loadPaidBooking(orderId);
    if (!booking && !seat) return new Response("This booking is not paid, so there is no receipt.", { status: 404 });
    const pdf = seat ? await seatReceipt(seat) : await receiptPdf(booking!);
    const download = url.searchParams.has("download");
    return new Response(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="Stallion-Marathon-receipt-${(seat ?? booking)!.ref}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (err) {
    if (err instanceof CashfreeError && err.status === 404) return new Response("Not found", { status: 404 });
    await reportError({ source: "receipt", path: "/booking/receipt", message: `Could not make a receipt: ${err instanceof Error ? err.message : err}`, extra: { order: orderId } });
    return new Response("We could not make the receipt just now. Please try again.", { status: 502 });
  }
}

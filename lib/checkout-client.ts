/** Cashfree's checkout in the browser, shared by the race booking form and the workshop form. */

// Online payment is on once the Cashfree mode is set for the build (see lib/cashfree.ts).
export const ONLINE = Boolean(process.env.NEXT_PUBLIC_CASHFREE_MODE);
export const MODE = process.env.NEXT_PUBLIC_CASHFREE_MODE === "production" ? "production" : "sandbox";

type CheckoutResult = {
  error?: { message?: string };
  redirect?: boolean;
  paymentDetails?: { paymentMessage?: string };
};
type CashfreeSdk = {
  checkout: (o: {
    paymentSessionId: string;
    redirectTarget: "_modal" | "_self" | HTMLElement;
    appearance?: { width: string; height: string };
  }) => Promise<CheckoutResult>;
};
declare global {
  interface Window {
    Cashfree?: (o: { mode: "sandbox" | "production" }) => CashfreeSdk;
  }
}

/** Loads Cashfree's checkout script once, when the first payment starts. */
export function loadCheckout() {
  return new Promise<boolean>((resolve) => {
    if (window.Cashfree) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.append(s);
  });
}

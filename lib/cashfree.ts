/**
 * Cashfree Payments, called from the server only. The keys come from
 * environment variables set in Vercel (and .env.local for testing), never
 * from the code:
 *
 *   NEXT_PUBLIC_CASHFREE_MODE  "sandbox" for test keys, "production" for live keys.
 *                              Also switches the Pay now button on, so it is public.
 *   CASHFREE_APP_ID            the App ID (Client ID)
 *   CASHFREE_SECRET_KEY        the Secret Key (Client Secret), server only
 */
const API_VERSION = "2025-01-01";

export type CashfreeOrder = {
  order_id: string;
  cf_order_id?: string | number;
  order_amount: number;
  order_currency: string;
  order_status: "ACTIVE" | "PAID" | "EXPIRED" | "TERMINATED" | "TERMINATION_REQUESTED" | string;
  payment_session_id?: string;
  customer_details?: { customer_name?: string; customer_email?: string; customer_phone?: string };
  order_tags?: Record<string, string> | null;
};

export type CashfreePayment = {
  cf_payment_id: string | number;
  payment_status: "SUCCESS" | "FAILED" | "USER_DROPPED" | "PENDING" | "NOT_ATTEMPTED" | string;
  payment_amount: number;
  payment_time?: string;
  payment_completion_time?: string;
  payment_group?: string;
  bank_reference?: string | null;
  payment_message?: string;
};

/** An error from Cashfree, with its HTTP status (404 means no such order). */
export class CashfreeError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export function cashfreeKeys() {
  const mode = process.env.NEXT_PUBLIC_CASHFREE_MODE?.trim() === "production" ? "production" : "sandbox";
  const id = process.env.CASHFREE_APP_ID?.trim();
  const secret = process.env.CASHFREE_SECRET_KEY?.trim();
  if (!process.env.NEXT_PUBLIC_CASHFREE_MODE?.trim() || !id || !secret) return null;
  return { mode, id, secret, base: mode === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg" } as const;
}

/** The secret, for checking webhook signatures. */
export const cashfreeSecret = () => cashfreeKeys()?.secret ?? null;

export async function cashfree<T>(path: string, init: { method: "GET" | "POST" | "PATCH"; body?: unknown }): Promise<T> {
  const keys = cashfreeKeys();
  if (!keys) throw new Error("Cashfree keys are not set.");
  const res = await fetch(`${keys.base}${path}`, {
    method: init.method,
    headers: {
      "x-client-id": keys.id,
      "x-client-secret": keys.secret,
      "x-api-version": API_VERSION,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const reason = (json as { message?: string }).message ?? `HTTP ${res.status}`;
    throw new CashfreeError(`Cashfree: ${reason}`, res.status);
  }
  return json as T;
}

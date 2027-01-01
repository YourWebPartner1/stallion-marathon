import { track } from "@/lib/analytics";
import { site } from "@/lib/content";

export type FormKind = "volunteer" | "school" | "workshop" | "adoption" | "sponsor";
export type FormResult = { via: "email"; inbox: string } | { via: "whatsapp"; link: string } | { via: "refused"; error: string };

/**
 * Sends a form's answers to its team inbox (/api/forms). If email can't be sent
 * (not set up, or a problem), the visitor's WhatsApp opens with the same
 * details instead, so no request is ever lost.
 */
export async function sendForm(kind: FormKind, heading: string, lines: [string, string][], website = ""): Promise<FormResult> {
  // Maya, 24 December 2026: volunteers sign up on WhatsApp, on this number, not by email.
  if (kind === "volunteer") {
    track("volunteer_signup");
    return openWhatsApp(site.phone, heading, lines);
  }
  track("group_enquiry_submit", { form: kind });
  try {
    const res = await fetch("/api/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, lines, website }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; inbox?: string; error?: string };
    if (res.ok && data.ok && data.inbox) return { via: "email", inbox: data.inbox };
    // Cannot be booked: say so, instead of sending it by WhatsApp.
    if (res.status === 409 && data.error) return { via: "refused", error: data.error };
  } catch {
    // fall through to WhatsApp
  }
  return openWhatsApp(site.whatsapp, heading, lines);
}

function openWhatsApp(number: string, heading: string, lines: [string, string][]): FormResult {
  const message = [`Stallion Marathon: ${heading.toLowerCase()}`, "", ...lines.map(([k, v]) => `${k}: ${v}`)].join("\n");
  const link = `https://wa.me/91${number}?text=${encodeURIComponent(message)}`;
  const tab = window.open(link, "_blank");
  if (tab) tab.opener = null;
  return { via: "whatsapp", link };
}

import { track } from "@/lib/analytics";
import { site } from "@/lib/content";

export type FormKind = "volunteer" | "school";
export type FormResult = { via: "email"; inbox: string } | { via: "whatsapp"; link: string };

/**
 * Sends a form's answers to its team inbox (/api/forms). If email can't be sent
 * (not set up, or a problem), the visitor's WhatsApp opens with the same
 * details instead, so no request is ever lost.
 */
export async function sendForm(kind: FormKind, heading: string, lines: [string, string][], website = ""): Promise<FormResult> {
  if (kind !== "volunteer") track("group_enquiry_submit", { form: kind });
  try {
    const res = await fetch("/api/forms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, lines, website }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; inbox?: string };
    if (res.ok && data.ok && data.inbox) return { via: "email", inbox: data.inbox };
  } catch {
    // fall through to WhatsApp
  }
  const message = [`Stallion Marathon: ${heading.toLowerCase()}`, "", ...lines.map(([k, v]) => `${k}: ${v}`)].join("\n");
  const link = `https://wa.me/91${site.whatsapp}?text=${encodeURIComponent(message)}`;
  const tab = window.open(link, "_blank");
  if (tab) tab.opener = null;
  return { via: "whatsapp", link };
}

"use client";

import { usePathname } from "next/navigation";
import { site } from "@/lib/content";

// Pages with their own bottom bar, or no need for the button.
const HIDDEN_ON = ["/book", "/booking", "/admin"];

/**
 * Phones only: a round WhatsApp button in the bottom corner, since many visitors prefer
 * WhatsApp to calling. Book Now lives in the header, which stays on screen while scrolling
 * (Maya, 20 December 2026), so it is not repeated here.
 */
export function MobileChatButton() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  const chat = `https://wa.me/91${site.whatsapp}?text=${encodeURIComponent("Hi Stallion Marathon, I have a question.")}`;
  return (
    <a
      href={chat}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on WhatsApp, ${site.whatsappDisplay} (opens WhatsApp)`}
      className="fixed bottom-[max(12px,env(safe-area-inset-bottom))] right-3 z-40 grid size-12 place-items-center rounded-full bg-[#25d366] text-[#0b2e1a] shadow-[0_4px_14px_rgba(30,17,70,0.45)] active:bg-[#f8f3fe] md:hidden"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-7" fill="currentColor">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.2a.4.4 0 0 0 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z" />
          </svg>
    </a>
  );
}

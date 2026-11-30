"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { bookHref, site } from "@/lib/content";

// Pages with their own bottom button or no need for one.
const HIDDEN_ON = ["/book", "/booking", "/admin", "/schools"];

/**
 * Phones only (change brief, 30 November 2026, suggested additions): a Book Your
 * Run bar fixed to the bottom of the screen, with a WhatsApp chat button beside
 * it, since many visitors prefer WhatsApp to calling. A spacer under the footer
 * keeps the bar from covering the last lines of the page.
 */
export function MobileBookBar() {
  const pathname = usePathname();
  if (HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  const chat = `https://wa.me/91${site.whatsapp}?text=${encodeURIComponent("Hi Stallion Marathon, I have a question.")}`;
  return (
    <>
      <div aria-hidden className="h-[72px] md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-[#f2b705]/40 bg-[#1e1146]/95 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur md:hidden">
        <Link
          href={bookHref}
          className="label flex min-h-12 flex-1 items-center justify-center bg-[#c6f432] px-4 text-[0.85rem] font-extrabold tracking-[0.12em] text-[#1e1146] active:bg-[#f8f3fe]"
        >
          Book Your Run
        </Link>
        <a
          href={chat}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat on WhatsApp, ${site.whatsappDisplay} (opens WhatsApp)`}
          className="flex min-h-12 items-center justify-center gap-2 bg-[#25d366] px-4 text-[0.95rem] font-semibold text-[#0b2e1a] active:bg-[#f8f3fe]"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="currentColor">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.2a.4.4 0 0 0 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z" />
          </svg>
          WhatsApp
        </a>
      </div>
    </>
  );
}

"use client";

import { track } from "@/lib/analytics";
import { site } from "@/lib/content";

/**
 * "Tell your friends" on the booking page (developer guide 4.13): the phone's own
 * share sheet where there is one, otherwise WhatsApp with the message filled in.
 */
export function ShareRun({ race }: { race: boolean }) {
  const text = `I'm running for the Stallion! Join me at Stallion Marathon ${race ? "Race Day, 14 March 2027 in Hyderabad" : "Virtual Run, 1 to 7 February 2027"}. How's your horsepower?`;
  const share = async () => {
    track("share_click", { method: typeof navigator.share === "function" ? "share_sheet" : "whatsapp", run_type: race ? "race_day" : "virtual" });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Stallion Marathon", text, url: site.url });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${site.url}`)}`, "_blank", "noopener,noreferrer");
  };
  return (
    <button
      type="button"
      onClick={share}
      className="label inline-flex cursor-pointer items-center justify-center border-0 bg-[#f2b705] px-6 py-4 text-[0.8rem] font-bold text-[#1e1146] transition-colors hover:bg-[#3b1f8e] hover:text-[#f8f3fe] print:hidden"
    >
      Share with friends
    </button>
  );
}

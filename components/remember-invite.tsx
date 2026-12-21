"use client";

import { useEffect } from "react";

/** Remembers which runner's invite page someone came from (30 days), so their booking counts for that runner. */
export function RememberInvite({ code }: { code: string }) {
  useEffect(() => {
    document.cookie = `sm_ref=${code}; Max-Age=${30 * 86400}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  }, [code]);
  return null;
}

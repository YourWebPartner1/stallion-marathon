"use client";

import { useEffect } from "react";

/** Remembers the school link a student or parent came through (60 days), so their booking counts for the school. */
export function RememberSchool({ code }: { code: string }) {
  useEffect(() => {
    document.cookie = `sm_school=${code}; Max-Age=${60 * 86400}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  }, [code]);
  return null;
}

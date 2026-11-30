"use client";

import { useEffect, useState } from "react";

/**
 * "1,240 runners booked": the live booking count from Maya's change brief. Shows
 * nothing until bookings pass the threshold set in lib/content.ts.
 */
export function BookingCount({ className = "" }: { className?: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/bookings/count")
      .then((r) => r.json())
      .then((d: { count?: number | null }) => live && typeof d.count === "number" && setCount(d.count))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  if (count == null) return null;
  return (
    <p className={`m-0 flex items-center gap-2 text-base font-semibold text-ink ${className}`}>
      <span aria-hidden className="size-2 animate-pulse rounded-full bg-[#c6f432]" />
      {count.toLocaleString("en-IN")} runners booked so far
    </p>
  );
}

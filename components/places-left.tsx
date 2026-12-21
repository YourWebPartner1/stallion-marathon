"use client";

import { useEffect, useState } from "react";
import { showPlacesLeftBelow } from "@/lib/content";

// One request shared by every card on the page; asked again after half a minute.
let asked: { at: number; left: Promise<Record<string, number>> } | null = null;
function places() {
  if (!asked || Date.now() - asked.at > 30_000)
    asked = {
      at: Date.now(),
      left: fetch("/api/places")
        .then((r) => r.json())
        .then((d) => d?.left ?? {})
        .catch(() => ({})),
    };
  return asked.left;
}

/**
 * "Sold out" or "N places left" for a package group, read live from the site
 * (developer guide 4.2 and 6). Shows nothing until loaded or when there is no limit.
 */
export function PlacesLeft({ group, always = false, className = "" }: { group: string; always?: boolean; className?: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    places().then((left) => {
      if (live && typeof left[group] === "number") setLeft(left[group]);
    });
    return () => {
      live = false;
    };
  }, [group]);
  if (left == null) return null;
  if (left === 0)
    return <span className={`w-fit whitespace-nowrap bg-[#b42318] px-2.5 py-1 text-sm font-bold uppercase tracking-wide text-white ${className}`}>Sold out</span>;
  if (!always && left > showPlacesLeftBelow) return null;
  return (
    <span className={`whitespace-nowrap text-base font-bold ${className}`}>
      {left} {left === 1 ? "place" : "places"} left
    </span>
  );
}

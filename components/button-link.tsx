import Link from "next/link";
import { Roll } from "@/components/roll";

/**
 * Call-to-action button. A booking link is lime with a small lift and glow (.book-btn in
 * globals.css); every other button is gold and fades to the page's ink colour on hover.
 * The ghost variant is a gold outline.
 */
export function ButtonLink({
  href,
  children,
  variant = "primary",
  size = "normal",
  className = "",
}: {
  href: string;
  children: string;
  variant?: "primary" | "ghost";
  /** "large": the hero's Book Now, the most visible thing on the first screen (change brief, 30 November 2026). */
  size?: "normal" | "large";
  className?: string;
}) {
  const scale =
    size === "large"
      ? "px-10 py-6 text-[1.2rem] shadow-[0_10px_30px_-8px_rgba(30,17,70,0.6)] max-[400px]:px-6 max-[400px]:text-[1.05rem] sm:px-14 sm:text-[1.35rem]"
      : "px-8 py-[18px] text-[1rem] max-[420px]:px-5 sm:px-10";
  // Lime is kept for booking buttons only (Maya, 20 December 2026); other buttons are gold.
  if (variant === "primary" && /^\/(categories|book)\b/.test(href))
    return (
      <Link href={href} className={`cta book-btn flex items-center justify-center whitespace-nowrap ${scale} ${className}`}>
        {children}
      </Link>
    );
  const look =
    variant === "primary"
      ? "border border-[#f2b705] bg-[#f2b705] text-[#1e1146]"
      : "border border-gold text-gold";
  return (
    <Link
      href={href}
      className={`cta group flex justify-center whitespace-nowrap transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-navy focus-visible:border-ink focus-visible:bg-ink focus-visible:text-navy ${scale} ${look} ${className}`}
    >
      <Roll text={children} under="text-navy" />
    </Link>
  );
}

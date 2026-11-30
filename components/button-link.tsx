import Link from "next/link";
import { Roll } from "@/components/roll";

/**
 * Call-to-action button, identical to the header's "Book now": Electric Lime, bold small
 * spaced capitals, no arrow. On hover the letters roll up one by one while the
 * button fades to the page's ink colour (ivory on dark sections, navy on light
 * ones). The primary gold is always the bright brand gold. The ghost variant is
 * the same button as a gold outline.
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
  /** "large": the hero's Book Your Run, the most visible thing on the first screen (change brief, 30 November 2026). */
  size?: "normal" | "large";
  className?: string;
}) {
  const scale =
    size === "large"
      ? "px-10 py-6 text-[1.05rem] font-extrabold tracking-[0.12em] shadow-[0_10px_30px_-8px_rgba(30,17,70,0.6)] sm:px-14 sm:text-[1.15rem]"
      : "px-8 py-[18px] text-[0.8rem] max-[420px]:px-5 max-[420px]:tracking-[0.14em] sm:px-10";
  const look =
    variant === "primary"
      ? "border border-[#c6f432] bg-[#c6f432] font-bold text-[#1e1146]"
      : "border border-gold text-gold";
  return (
    <Link
      href={href}
      className={`label group flex justify-center whitespace-nowrap transition-colors duration-500 hover:border-ink hover:bg-ink hover:text-navy focus-visible:border-ink focus-visible:bg-ink focus-visible:text-navy ${scale} ${look} ${className}`}
    >
      <Roll text={children} under="text-navy" />
    </Link>
  );
}

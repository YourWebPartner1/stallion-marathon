import Link from "next/link";
import { audiences } from "@/lib/content";

export function AudienceButtons({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Choose who you are" className={className}>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
        {[audiences[0], audiences[2], audiences[1], audiences[3]].map((a) => (
          <li key={a.href}>
            <Link
              href={a.href}
              className="flex min-h-[60px] w-full items-center justify-center border-2 border-[#f8f3fe]/70 bg-[#1e1146]/55 px-5 py-3 text-center text-[1.05rem] font-semibold leading-tight text-[#f8f3fe] backdrop-blur-sm transition-colors duration-300 hover:border-[#f2b705] hover:bg-[#f2b705] hover:text-[#1e1146] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c6f432] sm:text-[1.1rem]"
            >
              {a.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * The small "Not you? Choose another" line on each audience page, so the other
 * pages stay one tap away without their content being mixed in.
 */
export function NotYou({ current }: { current: (typeof audiences)[number]["href"] }) {
  const others = audiences.filter((a) => a.href !== current);
  return (
    <nav aria-label="Other visitors" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-base text-ink/70">
      <span>Not you? Choose another:</span>
      {others.map((a) => (
        <Link key={a.href} href={a.href} className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-gold decoration-2 underline-offset-4 hover:text-gold">
          {a.short}
        </Link>
      ))}
    </nav>
  );
}

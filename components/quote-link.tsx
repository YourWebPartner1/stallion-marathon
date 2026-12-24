"use client";

/** Goes to the quote form with this sponsorship already chosen. */
export function QuoteLink({ option, className = "" }: { option: string; className?: string }) {
  return (
    <a
      href="#quote"
      onClick={() => {
        const select = document.getElementById("sponsor-option") as HTMLSelectElement | null;
        if (select) select.value = option;
      }}
      className={`cta flex min-h-12 items-center justify-center whitespace-nowrap bg-[#f2b705] px-5 text-base text-[#1e1146] transition-colors hover:bg-[#1e1146] hover:text-[#f8f3fe] ${className}`}
    >
      Request quote<span className="sr-only">: {option}</span>
    </a>
  );
}

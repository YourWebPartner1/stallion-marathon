"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { bookHref, nav, site } from "@/lib/content";
import { NextCountdown } from "@/components/countdown";
import { Logo } from "@/components/logo";
import { Roll } from "@/components/roll";
import { lenisRef } from "@/lib/lenis";

// Smaller pages that are not in Maya's menu: shown only in the phone menu's second list, and in the footer.
const more = [
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];
const ease = [0.76, 0, 0.24, 1] as const; // ease-in-out for the curtain
const easeOut = [0.16, 1, 0.3, 1] as const; // soft landing for text
const easeIn = [0.7, 0, 0.84, 0] as const; // quick exit
const curve = (c: readonly number[]) => `cubic-bezier(${c.join(", ")})`;
const barTransition =
  "transform 0.64s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.32s cubic-bezier(0.16, 1, 0.3, 1)";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the menu on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // While the menu is open, pause scrolling. Smooth scroll is stopped and native
  // wheel/touch scrolling is blocked, but the scrollbar stays put so nothing shifts.
  useEffect(() => {
    if (!open) return;
    lenisRef.current?.stop();
    const block = (e: Event) => {
      if (!(e.target as HTMLElement).closest?.("#site-menu")) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      lenisRef.current?.start();
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      {/* A solid bar on every page and at every scroll position, so the menu and Book Now are always readable. */}
      <header className="fixed inset-x-0 top-0 z-50 bg-[#1e1146]">
        <div className="flex items-center gap-2 px-[clamp(12px,2.2vw,48px)] pb-2 pt-10 max-[400px]:gap-1 sm:gap-4">
          <Link href="/" aria-label="Stallion Marathon, home" className="group mr-auto block shrink-0">
            <Logo height={62} priority className="-my-[7px] transition-transform group-hover:scale-[1.03] max-sm:my-0 max-sm:h-[40px] max-sm:w-auto max-[400px]:!h-[32px] max-[340px]:!h-[28px]" />
          </Link>

          <nav aria-label="Main" className="hidden xl:block">
            <ul className="m-0 flex list-none items-center gap-[clamp(16px,1.7vw,34px)] p-0">
              {nav.map((item) => {
                const active = pathname === item.href, star = item.href === SPARKLING;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center whitespace-nowrap border-b-2 text-[1.05rem] font-semibold transition-colors ${star ? "sparkle " : ""}${
                        star
                          ? `text-[#c6f432] hover:text-[#f8f3fe] ${active ? "border-[#c6f432]" : "border-transparent"}`
                          : active
                            ? "border-[#f2b705] text-[#f2b705]"
                            : "border-transparent text-[#f8f3fe] hover:text-[#f2b705]"
                      }`}
                    >
                      {item.label}
                      {star && <Sparkles />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Tap-to-call from every page. */}
          <a
            href={`tel:+91${site.phone}`}
            aria-label={`Call ${site.phoneDisplay}`}
            title={`Call ${site.phoneDisplay}`}
            className="group flex size-11 shrink-0 items-center justify-center text-[#f2b705] max-[400px]:size-10 transition-colors hover:text-[#f8f3fe] xl:ml-3"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="currentColor">
              <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8z" />
            </svg>
          </a>

          <button
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
            className="group flex size-12 shrink-0 cursor-pointer items-center justify-center max-[400px]:size-10 xl:hidden"
          >
            {/* Open: the two bars meet in the middle and turn into an X. */}
            <span aria-hidden className="flex w-8 max-[400px]:w-7 flex-col items-center justify-center gap-2.5">
              <span
                className={`block h-1 w-full rounded-[1px] bg-gold will-change-transform ${open ? "[transform:translateY(7px)_rotate(45deg)]" : ""}`}
                style={{ transition: barTransition }}
              />
              <span
                className={`block h-1 w-full rounded-[1px] bg-gold will-change-transform ${open ? "[transform:translateY(-7px)_rotate(-45deg)]" : ""}`}
                style={{ transition: barTransition }}
              />
            </span>
          </button>

          {/* On the Virtual Run booking page (where the ads lead) it goes to that page's own booking box. */}
          {/* Always on the far right, on phones too, whether the menu is open or closed. */}
          <Link href={pathname === "/book/virtual-run" ? "/book/virtual-run#choose" : bookHref} onClick={() => setOpen(false)} className="cta book-btn flex min-h-11 shrink-0 items-center whitespace-nowrap px-4 text-[1rem] max-[400px]:px-3 max-[340px]:px-2.5 max-[400px]:text-[0.9rem] sm:px-6 sm:text-[1.05rem]">
            Book Now
          </Link>
        </div>
      </header>

      {/* Always in the page; hidden and inert while closed, like a native dialog.
          Every movement below is a CSS transition on transform or opacity, which the
          browser runs on its compositor thread, so it stays smooth even if the page is busy. */}
      <div
        id="site-menu"
        data-lenis-prevent
        aria-hidden={!open}
        inert={!open}
        className={`fixed left-0 top-0 z-40 h-[100svh] w-screen ${open ? "pointer-events-auto" : "pointer-events-none"}`}
      >
        {/* Curtain: four panels hinged at the top-right corner. Closed they are swung
            90° out of view; opening swings them in one after another, navy last. */}
        {["#f2b705", "#c99400", "#ab71e3", "#3b1f8e"].map((color, i) => (
          <div
            key={color}
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 will-change-transform [backface-visibility:hidden]"
            style={{
              backgroundColor: color,
              transformOrigin: "100% 0%",
              transform: open ? "rotate(0deg)" : "rotate(90deg)",
              transition: open
                ? `transform 1s ${curve(ease)} ${i * 0.09}s`
                : `transform 0.8s ${curve(ease)} ${0.2 + (3 - i) * 0.08}s`,
            }}
          />
        ))}

        <div
          className="relative h-full overflow-y-auto px-[clamp(20px,2.78vw,64px)] pb-[clamp(48px,5vw,80px)] pt-[clamp(120px,14vw,200px)] max-[1000px]:pb-12 max-[1000px]:pt-[140px] max-[1000px]:landscape:pb-6"
          style={{
            opacity: open ? 1 : 0,
            visibility: open ? "visible" : "hidden",
            transition: open
              ? `opacity 0.4s ${curve(easeOut)} 0.5s, visibility 0s linear 0s`
              : `opacity 0.35s ${curve(easeIn)}, visibility 0s linear 0.35s`,
          }}
        >
          {/* Two columns sharing the width 1 : 2, like the reference; stacked and centred below 1000px, side by side again on a sideways phone so it fits the short screen. */}
          <div className="flex gap-[clamp(2rem,6vw,6rem)] max-[1000px]:min-h-full max-[1000px]:flex-col max-[1000px]:justify-center max-[1000px]:landscape:flex-row max-[1000px]:landscape:justify-start">
            {/* Left column: countdown and small links on top, credit at the bottom. */}
            <div className="order-1 flex flex-1 flex-col justify-between gap-8 max-[1000px]:order-2">
              <div>
                <MenuLine as="div" open={open} index={0} delay={0.6}>
                  <NextCountdown
                    labelClass="text-[clamp(12px,0.9vw,14px)] text-gold"
                    valueClass="caps mt-1 text-[clamp(24px,2.5vw,36px)] tabular-nums text-ink"
                  />
                </MenuLine>
                <ul className="mt-[clamp(1.25rem,2vw,2rem)] flex flex-col text-[clamp(20px,1.94vw,30px)] font-light tracking-[-0.02em]">
                  {more.map((item, i) => (
                    <MenuLine key={item.href} open={open} index={i + 1} delay={0.6}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={pathname === item.href ? "page" : undefined}
                        className={`group flex w-fit leading-[1.43] ${pathname === item.href ? "text-gold" : "text-ink"}`}
                      >
                        <Roll text={item.label} under={pathname === item.href ? "text-ink" : "text-gold"} />
                      </Link>
                    </MenuLine>
                  ))}
                </ul>
              </div>

              {/* Credit, in the style of the reference's "A project by". */}
              <div className="flex flex-col items-start gap-2">
                <p className="text-[clamp(12px,0.9vw,14px)] text-gold">A project by</p>
                <MenuLine as="div" open={open} index={0} delay={0.85}>
                  <a
                    href="https://www.mayaverse.business/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="caps group flex w-fit text-[clamp(24px,2.5vw,36px)] text-ink"
                  >
                    <Roll text="MayaVerse" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </MenuLine>
              </div>
            </div>

            {/* Primary links, large serif. */}
            <nav aria-label="Phone menu" className="order-2 flex flex-[2] max-[1000px]:order-1 max-[1000px]:flex-none">
              <ul className="flex flex-col gap-[clamp(14px,min(2.78vw,3vh),40px)] text-[clamp(34px,min(5vw,8.5vh),76px)] tracking-[-0.02em] max-[1000px]:text-[clamp(30px,min(10vw,6.5vh),56px)]">
                {nav.map((item, i) => {
                  const active = pathname === item.href, star = item.href === SPARKLING;
                  return (
                    <MenuLine key={item.href} open={open} index={i} delay={0.55}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`display group flex w-fit leading-none ${star ? "sparkle text-[#c6f432]" : active ? "text-gold" : "text-ink"}`}
                      >
                        {/* Current page rests in gold and rolls to ivory; the rest do the opposite. */}
                        <Roll text={item.label} under={active || star ? "text-ink" : "text-gold"} />
                        {star && <Sparkles />}
                      </Link>
                    </MenuLine>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}

/** The menu item that sparkles, so that people press it (Maya, 30 December 2026). */
const SPARKLING = "/categories";

/** Electric lime stars twinkling round a menu item. Where each one is, its size and its moment: globals.css, "Sparkles". */
function Sparkles() {
  return (
    <span aria-hidden className="sparkles">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0c1 7.6 4.4 11 12 12-7.600 1-11 4.400-12 12-1-7.600-4.400-11-12-12 7.600-1 11-4.400 12-12z" />
        </svg>
      ))}
    </span>
  );
}

/** One menu line, rising from behind a mask once the curtain has dropped. */
function MenuLine({
  children,
  open,
  index,
  delay,
  as: Tag = "li",
}: {
  children: React.ReactNode;
  open: boolean;
  index: number;
  delay: number;
  /** "div" when the line isn't inside a list. */
  as?: "li" | "div";
}) {
  return (
    <Tag className="-my-[0.14em] block overflow-x-visible overflow-y-clip py-[0.14em]">
      <div
        className="will-change-transform"
        style={{
          transform: open ? "translateY(0)" : "translateY(110%)",
          transition: open
            ? `transform 1s ${curve(easeOut)} ${delay + index * 0.07}s`
            : `transform 0.35s ${curve(easeIn)}`,
        }}
      >
        {children}
      </div>
    </Tag>
  );
}


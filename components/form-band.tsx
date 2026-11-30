import type { ReactNode } from "react";

/** A ruled band: what the form is for on the left, the form on the right. */
export function FormBand({
  id,
  eyebrow,
  title,
  body,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-x-6 gap-y-10 border-y border-ink py-14 lg:grid-cols-12">
      <div className="flex flex-col gap-4 lg:col-span-5">
        <p className="m-0 text-sm text-ink/60">{eyebrow}</p>
        <h2 id={id} className="display m-0 max-w-[12em] text-[clamp(32px,3.15vw,60px)] leading-[1.05] tracking-[-0.02em]">
          {title}
        </h2>
        <p className="m-0 max-w-md text-lg leading-[1.35] text-ink/70">{body}</p>
      </div>
      <div className="lg:col-span-6 lg:col-start-7">{children}</div>
    </div>
  );
}

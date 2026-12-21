import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClassListForm } from "@/components/class-list-form";
import { site } from "@/lib/content";
import { priceOf } from "@/lib/packages";
import { schoolLink } from "@/lib/schools-groups";
import { getSchool, listBookings } from "@/lib/store";

export const metadata: Metadata = { title: "Your students", robots: { index: false, follow: false } };

/** The coordinator's private page (developer guide 4.8): who has booked, and a class list upload. */
export default function CoordinatorPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-[max(96px,8.33vw)] pt-[clamp(128px,10vw,160px)]">
        <div className="mx-auto max-w-5xl">
          <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>{searchParams.then((q) => <Coordinator code={String(q.code ?? "")} k={String(q.k ?? "")} />)}</Suspense>
        </div>
      </section>
    </div>
  );
}

async function Coordinator({ code, k }: { code: string; k: string }) {
  await connection();
  const s = await getSchool(code.toLowerCase());
  if (!s || !k || k !== s.key)
    return (
      <div className="flex flex-col gap-4">
        <h1 className="display m-0 text-[clamp(36px,3.6vw,64px)] leading-none">This link doesn&rsquo;t work</h1>
        <p className="m-0 text-lg">Please open the coordinator link from your Stallion Marathon email, or write to {site.email}.</p>
      </div>
    );
  const rows = (await listBookings()).filter((b) => b.school === s.code && b.status !== "refunded");
  const paid = rows.filter((b) => b.status === "paid");
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <p className="label m-0 text-gold">Coordinator · private page</p>
        <h1 className="display m-0 text-[clamp(36px,4vw,72px)] leading-none">{s.name}</h1>
        <p className="m-0 text-lg">
          <strong>{paid.length}</strong> booked and paid{rows.length > paid.length ? `, ${rows.length - paid.length} waiting for payment` : ""}.
        </p>
        <p className="m-0 break-all text-base">
          Link for students and parents: <a href={schoolLink(s)} className="font-semibold underline">{schoolLink(s)}</a>
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="display m-0 text-[clamp(26px,2.4vw,40px)] leading-none">Who has booked</h2>
        {rows.length === 0 ? (
          <p className="m-0 text-base text-ink/70">No bookings through your link yet. Share it on the class WhatsApp group.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-base">
              <thead>
                <tr className="border-b-2 border-ink text-sm uppercase tracking-wide text-ink/70">
                  <th className="py-2 pr-3">Runner</th>
                  <th className="py-2 pr-3">Run</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.orderId} className="border-b border-ink/15">
                    <td className="py-2 pr-3 font-semibold">{b.runner}</td>
                    <td className="py-2 pr-3">{priceOf(b.pkgId)?.pkg.name ?? b.pkgName}</td>
                    <td className="py-2 pr-3">{b.status === "paid" ? "Paid" : "Waiting for payment"}</td>
                    <td className="py-2">{b.detailsDue ? "Still to complete" : "Complete"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="m-0 text-sm text-ink/60">Only names and runs are shown here; contact details stay with the Stallion team.</p>
      </section>

      <section className="flex flex-col gap-3 border-t border-ink/20 pt-8">
        <h2 className="display m-0 text-[clamp(26px,2.4vw,40px)] leading-none">Register a whole class</h2>
        <p className="m-0 max-w-3xl text-base text-ink/80">
          School paying for everyone together? Send us the list: one student per line, with name, class, date of birth, T-shirt size and a parent&apos;s phone. Paste it from Excel or
          upload a CSV file. Our team checks it and sends the school one invoice.
        </p>
        {s.lists?.length ? (
          <p className="m-0 text-base">
            Already sent: {s.lists.map((l) => `${l.rows} students on ${new Date(l.at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`).join("; ")}.
          </p>
        ) : null}
        <ClassListForm code={s.code} k={k} />
      </section>
    </div>
  );
}

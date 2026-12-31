import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ADMIN_COOKIE, isValidSession } from "@/lib/admin-auth";
import { publicWorkshops } from "@/lib/book-slots";
import { seatWhen, sessionsOf } from "@/lib/seats";
import { listSeats } from "@/lib/store";

export const metadata: Metadata = { title: "Workshop seats (team)", robots: { index: false, follow: false } };

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Team only: the workshop seats people have paid for online, by day and time. */
export default function AdminWorkshopsPage() {
  return (
    <div className="theme-light bg-navy text-ink">
      <section className="px-[max(20px,2.78vw)] pb-24 pt-[max(120px,9.44vw)]">
        <Suspense fallback={<p className="m-0 text-lg">Loading…</p>}>
          <Seats />
        </Suspense>
      </section>
    </div>
  );
}

async function Seats() {
  await connection();
  if (!isValidSession((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin");
  const all = await listSeats();
  const paid = all.filter((s) => s.status === "paid");
  // Only for the order of the list, February before March: the year here is never shown or saved.
  const when = (s: (typeof all)[number]) => Math.min(...sessionsOf(s).map((x) => Date.parse(`${x.day} 2027`) / 864e5 + (publicWorkshops.febSlots.indexOf(x.time) + 1) / 10));
  const list = [...all].sort((a, b) => when(a) - when(b));
  return (
    <div className="flex flex-col gap-8">
      <div className="border-b border-ink pb-6">
        <Link href="/admin" className="text-base underline underline-offset-4">
          All bookings
        </Link>
        <h1 className="display m-0 mt-3 text-[clamp(36px,3.4vw,64px)] leading-none">Workshop seats</h1>
        <p className="m-0 mt-4 text-lg">
          {paid.length} paid bookings, {paid.reduce((n, s) => n + s.people, 0)} people, {rupees(paid.reduce((n, s) => n + s.total, 0))} collected (incl. GST)
        </p>
      </div>
      {list.length === 0 && <p className="m-0 text-lg">No paid workshop bookings yet.</p>}
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {list.map((s) => (
          <li key={s.orderId} className="flex flex-col gap-2 border border-ink/20 p-5 text-base leading-[1.5]">
            <strong className="text-lg">
              {seatWhen(s).join("; ")} · {s.people} {s.people === 1 ? "person" : "people"}
              {s.status === "refunded" && " · Refunded"}
            </strong>
            <span>{s.workshops.join(", ")}</span>
            <span className="[overflow-wrap:anywhere]">
              {s.name} · <a href={`tel:+91${s.phone}`}>+91 {s.phone}</a> · <a href={`mailto:${s.email}`}>{s.email}</a>
            </span>
            <span className="text-ink/70 [overflow-wrap:anywhere]">
              {s.ref} · {rupees(s.total)} · {s.method} · {s.paidAt} · Order {s.orderId}
              {s.refunded ? ` · Refunded ${rupees(s.refunded)}` : ""}
            </span>
            {s.status === "paid" && (
              <form method="post" action="/api/admin/bookings/refund" className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-ink/15 pt-4">
                <input type="hidden" name="order" value={s.orderId} />
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="confirm" required className="size-5 accent-[#3b1f8e]" />I refunded this in the Cashfree dashboard
                </label>
                <button type="submit" className="label cursor-pointer border border-ink/40 bg-transparent px-4 py-2 text-[0.75rem] text-ink hover:bg-ink hover:text-navy">
                  Mark as refunded
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

import { publicWorkshops } from "@/lib/book-slots";

/** The public workshops: the timed January sessions, and the February week. */
export function PublicWorkshopTimes() {
  return (
    <>
      <p className="m-0 text-lg font-bold">{publicWorkshops.natureDates}</p>
      <p className="m-0 mb-3 text-lg leading-[1.4]">With {publicWorkshops.by}</p>
      <ul className="m-0 mb-6 flex list-none flex-col border-t border-current/20 p-0">
        {publicWorkshops.slots.map((s) => (
          <li key={s.time} className="grid grid-cols-[6.5rem_1fr] gap-4 border-b border-current/20 py-3 text-lg leading-[1.3]">
            <span className="font-bold tabular-nums">{s.time}</span>
            <span>{s.title}</span>
          </li>
        ))}
      </ul>
      <p className="m-0 text-lg font-bold">{publicWorkshops.dates}</p>
      <p className="m-0 mb-6 text-lg leading-[1.4]">{publicWorkshops.topic}. We will share the times soon.</p>
      <p className="m-0 mb-6 text-lg leading-[1.4]">
        <strong className="font-bold">{publicWorkshops.price} per workshop</strong> for people who are not running. Our team will contact you about payment.
      </p>
    </>
  );
}

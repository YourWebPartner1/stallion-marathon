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
      <p className="m-0 mb-3 text-lg leading-[1.4]">With {publicWorkshops.febBy}</p>
      <ul className="m-0 mb-3 flex list-none flex-col border-t border-current/20 p-0">
        {publicWorkshops.febTopics.map((t) => (
          <li key={t} className="border-b border-current/20 py-3 text-lg leading-[1.3]">{t}</li>
        ))}
      </ul>
      <p className="m-0 mb-6 text-lg leading-[1.4]">Three slots a day: morning, afternoon and evening. {publicWorkshops.febLength} each.</p>
      <p className="m-0 mb-3 border-y border-current/20 py-3 text-lg leading-[1.3]">{publicWorkshops.paw}, {publicWorkshops.dates}</p>
      <p className="m-0 mb-6 text-lg leading-[1.4]">Book your seat and we will send you a confirmation.</p>
      <p className="m-0 mb-6 text-lg leading-[1.4]">
        For people who aren’t participating in the marathon: <strong className="font-bold">{publicWorkshops.price} for the first workshop, {publicWorkshops.extraPrice} for each extra one</strong>. {publicWorkshops.batch}. Our team will contact you about payment.
      </p>
    </>
  );
}

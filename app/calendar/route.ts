import { site, venue } from "@/lib/content";

/**
 * Calendar invite for the booking page (developer guide 4.13): /calendar?run=virtual
 * or /calendar?run=race downloads an .ics file that phones and Outlook open as an event.
 * Both are all-day events, since the race start time is still to be announced.
 */
export function GET(request: Request) {
  const run = new URL(request.url).searchParams.get("run") === "race" ? "race" : "virtual";
  const event =
    run === "virtual"
      ? {
          uid: "virtual-run-2027@stallionmarathon.com",
          start: "20270201",
          end: "20270208", // the day after the last day, as calendars expect
          title: "Stallion Marathon: Virtual Run",
          where: "Anywhere in India",
          about: "Run your distance any day from 1 to 7 February 2027 and send your proof.",
        }
      : {
          uid: "race-day-2027@stallionmarathon.com",
          start: "20270314",
          end: "20270315",
          title: "Stallion Marathon: Race Day",
          where: venue.address,
          about: "Race Day, Chapter I. Start time, BIB collection and route details will be shared before race day.",
        };
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Stallion Marathon//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    "DTSTAMP:20261215T000000Z",
    `DTSTART;VALUE=DATE:${event.start}`,
    `DTEND;VALUE=DATE:${event.end}`,
    `SUMMARY:${esc(event.title)}`,
    `LOCATION:${esc(event.where)}`,
    `DESCRIPTION:${esc(`${event.about} ${site.url}`)}`,
    `URL:${site.url}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(`${event.title} is tomorrow`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="stallion-${run === "race" ? "race-day" : "virtual-run"}.ics"`,
      "Cache-Control": "public, max-age=86400",
    },
  });
}

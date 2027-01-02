import { fromPrice, raceTime, venue } from "@/lib/content";
import { GST } from "@/lib/packages";

/**
 * What Book Now opens (Maya, December 2026): four things to book, each with its own page of
 * details, like the event's page on AllEvents. The words follow her AllEvents listing, with the
 * dates and distances this website uses.
 */
export type SlotId = "workshops" | "virtual-run" | "marathon" | "adoption-drive";
export type BookSlot = {
  id: SlotId;
  title: string;
  /** Small line above the title. */
  who: string;
  date: string;
  /** One line on the Book Now page. */
  line: string;
  button: string;
  highlights: { label: string; value: string }[];
  about: { title?: string; text?: string[]; list?: string[] }[];
};

/** Shown until the team gives the time. */
export const TIME_TBC = "Time to be confirmed";

/** A workshop anyone can book. With its own `day` it is held on that day only, at `time` or at one of `times`, chosen by the visitor. Without a day, the visitor chooses a February day and time. */
export type PublicWorkshop = { title: string; day?: string; time?: string; times?: string[] };

/**
 * Maya, 31 December 2026 (her last answers): WildTales for everyone is on 20 March only, Butterflies at 7-9
 * and 9-11 am and Birds at 4-6 pm. Save the Sparrow is on 15 March; its time is still to come, and it opens
 * for booking when `time` is set here. No Paw Memories workshop.
 */
const publicList: PublicWorkshop[] = [
  { title: "Snake Awareness Programme" },
  { title: "Reptile Interaction" },
  { title: "Butterflies and Us", day: "20 March", times: ["7–9 am", "9–11 am"] },
  { title: "Birds with Merlin", day: "20 March", time: "4–6 pm" },
  { title: "Save the Sparrow", day: "15 March", time: TIME_TBC },
];

/** Public workshops, for people who are not running: 1 to 7 February, then March. */
export const publicWorkshops = {
  /** The snake and reptile week. */
  dates: "1–7 February 2027",
  marchDates: "15 and 20 March 2027",
  /** Confirmed by Maya, 31 December 2026. */
  marchYear: 2027,
  /** Maya, 25 December 2026: for people who are not running, the first is 299 and each extra one 200. */
  first: 299,
  extra: 200,
  price: "₹299 + GST",
  extraPrice: "₹200 + GST",
  /** Seats in one workshop at one time (Maya, 31 December 2026: 60 for everyone, 100 for runners), and the most people in one online booking. */
  batchMax: 60,
  peopleMax: 20,
  /** Maya, 25 December 2026: Kacche Raaste, three slots a day, 90 minutes each. */
  febBy: "Kacche Raaste Nature Awareness Center",
  febDays: ["1 February", "2 February", "3 February", "4 February", "5 February", "6 February", "7 February"],
  febSlots: ["Morning", "Afternoon", "Evening"],
  febLength: "90 minutes",
  where: "Lemerian Workin Café, with some at T‑Hub, Hyderabad",
  all: publicList,
  list: publicList.map((w) => w.title),
};

/** Shown with a workshop that cannot be booked yet. */
export const NOT_OPEN = "Booking is not open yet";
/** A workshop opens for booking, for everyone and for runners, once its time is known. */
export const bookable = (w: PublicWorkshop) => w.time !== TIME_TBC;
export const bookableTitles = () => publicList.filter(bookable).map((w) => w.title);
/** "3 February 2027" */
export const withYear = (day: string) => `${day} ${day.endsWith("February") ? 2027 : publicWorkshops.marchYear}`;

/** One booked workshop with its day and time. */
export type Session = { workshop: string; day: string; time: string };

/** True when a chosen workshop needs a February day and time from the visitor. */
export const needsSlot = (chosen: string[]) => publicList.some((w) => !w.day && chosen.includes(w.title));

/** The workshop held at more than one time on its own day: the visitor chooses one. */
export const slotted = publicList.find((w) => w.times)!;
export const slotTimes = slotted.times!;

/** Each chosen workshop with its day and time: its own, or the ones the visitor chose (`slot`: the time of the workshop above). */
export const sessionsFor = (chosen: string[], day: string, time: string, slot: string): Session[] =>
  publicList.filter((w) => chosen.includes(w.title)).map((w) => ({ workshop: w.title, day: w.day ?? day, time: w.times ? slot : w.day ? (w.time ?? TIME_TBC) : time }));

/** "20 March, 4–6 pm" */
export const dayAndTime = (w: { day?: string; time?: string; times?: string[] }) => [w.day, w.times ? w.times.join(" or ") : w.time === TIME_TBC ? "time to be confirmed" : w.time].filter(Boolean).join(", ");

/** Price, GST and total in rupees, worked out the same way on the page and the server. */
export function seatPrice(workshops: number, people: number) {
  const price = workshops > 0 ? (publicWorkshops.first + publicWorkshops.extra * (workshops - 1)) * people : 0;
  const gst = Math.round(price * GST);
  return { price, gst, total: price + gst };
}

export const bookSlots: BookSlot[] = [
  {
    id: "workshops",
    title: "Workshops for everyone",
    who: "No race booking needed",
    date: "1–7 February, 15 and 20 March",
    line: "Meet snakes and reptiles in February. Birds, butterflies and sparrows in March.",
    button: "See workshops",
    highlights: [
      { label: "When", value: `${publicWorkshops.dates}, then ${publicWorkshops.marchDates}` },
      { label: "How long", value: `${publicWorkshops.febLength} each in February` },
      { label: "Price", value: `${publicWorkshops.price} for the first, ${publicWorkshops.extraPrice} for each extra one` },
      { label: "Where", value: `February: ${publicWorkshops.where}. March: outdoors, we will email you the place.` },
    ],
    about: [
      { title: "Snakes and reptiles, 1–7 February", text: [`By ${publicWorkshops.febBy}. Morning, afternoon or evening.`] },
      { title: "Butterflies and birds, 20 March", text: ["With Sohail Madan, WildTales Foundation. Butterflies and Us at 7–9 am or 9–11 am. Birds with Merlin at 4–6 pm. Outdoors."] },
      { title: "Save the Sparrow, 15 March", text: ["By Animal Warriors Conservation Society. Outdoors. We will tell you the time."] },
    ],
  },
  {
    id: "virtual-run",
    title: "Virtual Run",
    who: "Anywhere in India",
    date: "1–7 February 2027",
    line: "Run your distance wherever you are. Medal and goodie bag sent home.",
    button: "See Virtual Run",
    highlights: [
      { label: "Dates", value: "1–7 February 2027" },
      { label: "Where", value: "Anywhere in India" },
      { label: "Distances", value: "5 to 50 km" },
      { label: "Price", value: `From ${fromPrice.virtual} + GST` },
    ],
    about: [
      { text: ["Can’t be in Hyderabad? Run with us virtually. Choose your distance, run from any city in India between 1 and 7 February 2027, and record it on a running app."] },
      { title: "What you get", list: ["A finisher’s medal and a goodie bag, sent to your home", "One free workshop with the Stallion team, if you can attend in Hyderabad", "Winners earn a premium ticket to Stallion Marathon, Hyderabad, on 14 March 2027"] },
      { title: "How it works", list: ["Choose your distance and book.", "Run it in one go, on any day from 1 to 7 February.", "Send us a screenshot from your running app (Strava, Nike Run Club, Garmin, Apple Fitness and more) by 7 February.", "Your medal and goodie bag come to your home."] },
    ],
  },
  {
    id: "marathon",
    title: "Stallion Marathon",
    who: "Chapter I, Hyderabad",
    date: "14 March 2027",
    line: "Race Day, led by a Stallion. From a 1 km kids’ run to 50 km.",
    button: "See Race Day",
    highlights: [
      { label: "Date", value: venue.date },
      { label: "Start time", value: raceTime },
      { label: "Where", value: "Gachibowli Stadium, Hyderabad" },
      { label: "Price", value: `${fromPrice.kids} to ${fromPrice.vip} + GST` },
    ],
    about: [
      { text: ["Hyderabad is about to run. On 14 March 2027, Stallion Marathon brings together thousands of working professionals, students, families and first-time runners for one big day of movement, community and giving back.", "A Stallion does not wait for permission. It runs. Stallion Marathon is a community run designed especially for the working class, because the people who work the hardest rarely get a day that is made for them. This is that day."] },
      { title: "Distances", text: ["5, 8, 10, 12, 15 and 21 km in Basic, Standard and Premium. 33, 42 and 50 km in Premium. Kids under 12 run 1, 2 or 3 km."] },
      { title: "What you can expect", list: ["A race day led by a Stallion", "Runners from schools, colleges, companies and the wider community", "Volunteers supporting you along the way", "Timing and a finisher medal for Standard and Premium runners"] },
      { title: "Who should join", list: ["First-time runners who want a friendly start", "Working professionals, with their teams", "Students and college groups", "Families who want to be active together", "Experienced runners chasing a time"] },
      { title: "Run for a cause", text: ["A portion of our profits goes to animal care and NGO partners."] },
      { title: "Good to know", list: ["Register with your correct name, phone number and email. We use them for your race BIB, timing and messages.", "Consult a doctor before taking part if you have any health concerns.", "Race day information, reporting time, route and kit collection details are sent to registered runners by email.", "Please follow the organisers, volunteers and medical staff on the day."] },
    ],
  },
  {
    id: "adoption-drive",
    title: "Pet adoption drive",
    who: "By all our partner NGOs",
    date: "14 March 2027, 4 pm",
    line: "After the Marathon, meet pets who are looking for a home.",
    button: "See adoption drive",
    highlights: [
      { label: "Date", value: venue.date },
      { label: "Time", value: "4 pm, after the Marathon" },
      { label: "Where", value: "Gachibowli Stadium, Hyderabad" },
      { label: "By", value: "All our partner NGOs" },
    ],
    about: [
      { text: ["When the running is done, our partner NGOs hold an adoption drive for pets at the stadium.", "Meet the animals, talk to the NGO teams, and see if one of them belongs with you."] },
    ],
  },
];
export const slotById = (id: SlotId) => bookSlots.find((s) => s.id === id)!;

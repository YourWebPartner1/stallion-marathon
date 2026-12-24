import { fromPrice, venue } from "@/lib/content";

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

/**
 * Public workshops. Maya, 24 December 2026: birds and butterflies with WildTales on 16 to 20 January
 * only, and her Book Now list has the public workshops on 1 to 7 February.
 */
export const publicWorkshops = {
  dates: "1–7 February 2027",
  natureDates: "16–20 January 2027",
  natureDays: ["16 January", "17 January", "18 January", "19 January", "20 January"],
  price: "₹299",
  slots: [
    { time: "7–9 am", title: "Birds" },
    { time: "9–11 am", title: "Butterflies" },
    { time: "4–6 pm", title: "Birds" },
  ],
  by: "WildTales Foundation",
  topic: "Animal care and personal hygiene",
  where: "Lemerian Workin Café, with some at T‑Hub, Hyderabad",
};

export const bookSlots: BookSlot[] = [
  {
    id: "workshops",
    title: "Workshops for everyone",
    who: "No race booking needed",
    date: "16–20 Jan and 1–7 Feb 2027",
    line: "Birds and butterflies in January. Animal care and personal hygiene in February.",
    button: "See workshops",
    highlights: [
      { label: "Birds and butterflies", value: publicWorkshops.natureDates },
      { label: publicWorkshops.topic, value: publicWorkshops.dates },
      { label: "Price", value: `${publicWorkshops.price} per workshop` },
      { label: "Where", value: publicWorkshops.where },
      { label: "Who can come", value: "Everyone, including people who are not running" },
    ],
    about: [
      { text: ["Public workshops on animal care and personal hygiene, in small batches. Most are at Lemerian Workin Café and some at T-Hub. Specialised NGOs run the day’s workshops."] },
      { title: "Birds and butterflies with WildTales Foundation", text: ["From 16 to 20 January, WildTales Foundation leads bird sessions at 7 to 9 am and 4 to 6 pm, and a butterfly session at 9 to 11 am."] },
      { title: "Already running with us?", text: ["Runners have their own free workshops, before and after the race. See the Workshops page."] },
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
      { title: "What you get", list: ["A finisher’s medal and a goodie bag, sent to your home", "Free workshops with the Stallion team, if you can attend in Hyderabad", "Winners earn a premium ticket to Stallion Marathon, Hyderabad, on 14 March 2027"] },
      { title: "How it works", list: ["Choose your distance and book.", "Run it in one go, on any day from 1 to 7 February.", "Send us a screenshot from your running app by 7 February.", "Your medal and goodie bag come to your home."] },
    ],
  },
  {
    id: "marathon",
    title: "Stallion Marathon",
    who: "Chapter I, Hyderabad",
    date: "14 March 2027",
    line: "Race Day, led by a stallion. From a 1 km kids’ run to 50 km.",
    button: "See Race Day",
    highlights: [
      { label: "Date", value: venue.date },
      { label: "Start time", value: "To be announced" },
      { label: "Where", value: "Gachibowli Stadium, Hyderabad" },
      { label: "Price", value: `${fromPrice.kids} to ${fromPrice.vip} + GST` },
    ],
    about: [
      { text: ["Hyderabad is about to run. On 14 March 2027, Stallion Marathon brings together thousands of working professionals, students, families and first-time runners for one big day of movement, community and giving back.", "A stallion does not wait for permission. It runs. Stallion Marathon is a community run designed especially for the working class, because the people who work the hardest rarely get a day that is made for them. This is that day."] },
      { title: "Distances", text: ["5, 8, 10, 12, 15 and 21 km in Basic, Standard and Premium. 33, 42 and 50 km in Premium. Kids under 12 run 1, 2 or 3 km."] },
      { title: "What you can expect", list: ["A race day led by a stallion", "Runners from schools, colleges, companies and the wider community", "Volunteers supporting you along the way", "Timing and a finisher medal for Standard and Premium runners"] },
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
    line: "After the marathon, meet pets who are looking for a home.",
    button: "See adoption drive",
    highlights: [
      { label: "Date", value: venue.date },
      { label: "Time", value: "4 pm, after the marathon" },
      { label: "Where", value: "Gachibowli Stadium, Hyderabad" },
      { label: "By", value: "All our partner NGOs" },
    ],
    about: [
      { text: ["When the running is done, our partner NGOs hold an adoption drive for pets at the stadium.", "Meet the animals, talk to the NGO teams, and see if one of them belongs with you."] },
    ],
  },
];
export const slotById = (id: SlotId) => bookSlots.find((s) => s.id === id)!;

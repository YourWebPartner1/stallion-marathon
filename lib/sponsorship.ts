/**
 * The Sponsorship page, in the words of Maya's project document (December 2026). She asked for it
 * "same as written" but with no prices anywhere: people request a quote instead. So the amounts,
 * the totals and the event budget are left out here on purpose. The share of profit for NGOs is
 * not given as a number either (Maya, 30 November 2026).
 */
export const sponsorGlance = [
  { label: "Date", value: "Sunday, 14 March 2027" },
  { label: "Venue", value: "GMCB Athletic Stadium, Gachibowli, Hyderabad" },
  { label: "Distances", value: "From a 1 km walk to 50 km" },
  { label: "Volunteers", value: "Over 400" },
  { label: "Outreach", value: "500 schools and 50 colleges" },
  { label: "Workshops", value: "25+, free, in small groups of 30 to 100" },
];
export const sponsorTiers = [
  { name: "Prime Sponsor", available: "4 partners" },
  { name: "Associate Sponsor", available: "8 partners" },
  { name: "Canopy Sponsor", available: "10 partners" },
  { name: "Goodie Sponsor", available: "By agreement" },
];
export const sponsorStalls = ["4 ft × 4 ft", "6 ft × 6 ft", "10 ft × 6 ft"];
export const sponsorBeyond = [
  { name: "Virtual run sponsor", body: "Sponsorship of Stallion Virtual, the All India virtual run." },
  {
    name: "Animal care workshop day",
    body: "A workshop day held separately from the marathon, open to non-participants. Specialised NGOs run the day’s workshops in 3 to 4 batches. A workshop-day sponsor is named on the day as “Powered by [sponsor name]”.",
  },
];
export const sponsorBenefits = [
  { label: "Visibility on the day", value: "Logos on the start and finish gantry, stage, expo tents and event materials. On the official T-shirt, logos appear on the upper half only, placed by tier." },
  { label: "Reach", value: "A big event: runners from across Hyderabad, over 400 volunteers and their families, plus students and staff across 500 schools and 50 colleges." },
  { label: "Purpose", value: "Association with animal care and wildlife conservation, delivered with named NGO partners, with a portion of profit committed to them." },
  { label: "Wellness platform", value: "A direct connection with health, wellness and education audiences through 25+ workshops on body, mind and spirit." },
  { label: "Hospitality and content", value: "VIP-section hospitality, plus photography, drone footage and an aftermovie carrying partner credits." },
  { label: "Accountability", value: "A post-event report on reach, participation and NGO contributions." },
];
export const sponsorReach = [
  { who: "Children and adults, through school, college and public outreach", reach: "More than 60,000", outcome: "Connects work efficiency with animal care and personal hygiene" },
  { who: "Race and workshop participants", reach: "Runners of every age and level", outcome: "Builds body, mind and spirit, and makes them humbler, better citizens" },
  { who: "NGO partners", reach: "A portion of total combined profit", outcome: "Funds animal care and welfare programmes" },
  { who: "The wider community", reach: "A sound-mind, sound-body society", outcome: "Creates future volunteers and ambassadors for work efficiency and animal welfare" },
];
export const sponsorContact = { name: "Shaikh Arbaaz Ali", role: "Managing Director, Lemerian Workin Pvt Ltd", phone: "9160601406", phoneDisplay: "+91 91606 01406" };
/** What a quote can be for: the choices in the form. */
export const quoteOptions = [...sponsorTiers.map((t) => t.name), ...sponsorStalls.map((s) => `Bib collection day stall, ${s}`), ...sponsorBeyond.map((b) => b.name), "Not sure yet"];

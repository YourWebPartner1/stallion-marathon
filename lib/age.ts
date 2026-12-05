/**
 * Under-18 check (Maya, 30 November 2026): every runner accepts the terms, and
 * a runner under 18 also ticks "my parent or guardian has given permission".
 * Age is counted on race day, 14 March 2027, so the rule is the same for every runner.
 */
const RACE_DAY = new Date("2027-03-14T00:00:00+05:30");

export function isMinor(dob: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!m) return false;
  const eighteenth = new Date(`${Number(m[1]) + 18}-${m[2]}-${m[3]}T00:00:00+05:30`);
  return eighteenth > RACE_DAY;
}

export const parentConsentNote = "Under 18: parent or guardian permission given";

/** A real date of birth: a valid date, not in the future, and not before 1920. */
export function validDob(dob: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!m) return false;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return false;
  return Number(m[1]) >= 1920 && d.getTime() <= Date.now();
}

// All dates in the app are 'YYYY-MM-DD' strings (local time).

export const GESTATION_DAYS = 283; // typical dairy cow gestation
export const DRY_OFF_DAYS_BEFORE_CALVING = 60;
export const PREGNANCY_CHECK_DAYS = 60; // days after insemination

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISO(s);
  return toISODate(d) === s; // rejects things like 2026-02-31
}

export function addDays(iso: string, days: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function monthStart(iso: string = toISODate()): string {
  return iso.slice(0, 7) + '-01';
}

export function monthEnd(iso: string = toISODate()): string {
  const d = parseISO(monthStart(iso));
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  return toISODate(d);
}

export const calvingFromInsemination = (insemDate: string) => addDays(insemDate, GESTATION_DAYS);
export const dryOffFromCalving = (calvingDate: string) =>
  addDays(calvingDate, -DRY_OFF_DAYS_BEFORE_CALVING);
export const pregnancyCheckFromInsemination = (insemDate: string) =>
  addDays(insemDate, PREGNANCY_CHECK_DAYS);

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((parseISO(toIso).getTime() - parseISO(fromIso).getTime()) / 86400000);
}

/** "3y 2m" / "8m" style age from a date of birth. */
export function ageText(dob: string | null): string {
  if (!dob || !isValidDate(dob)) return '-';
  const days = daysBetween(dob, toISODate());
  if (days < 0) return '-';
  const months = Math.floor(days / 30.4375);
  const y = Math.floor(months / 12);
  const m = months % 12;
  return y > 0 ? `${y}y ${m}m` : `${m}m`;
}

/* ---------------------- AI / mating schedule ---------------------- */

export const AI_NEXT_CHECK_DAYS = 21;       // heat-return check
export const AI_DRY_OFF_DAYS = 223;         // 283 - 60 days before calving
export const AI_CALVING_DAYS = GESTATION_DAYS; // 283

/** Everything that is calculated automatically when an AI / mating event is saved. */
export function aiSchedule(aiDate: string) {
  return {
    next_check_date: addDays(aiDate, AI_NEXT_CHECK_DAYS),
    dry_off_date: addDays(aiDate, AI_DRY_OFF_DAYS),
    expected_calving_date: addDays(aiDate, AI_CALVING_DAYS),
  };
}

/* ---------------------- week / month periods ---------------------- */

/** Monday of the week containing `iso`. */
export function weekStart(iso: string = toISODate()): string {
  const day = (parseISO(iso).getDay() + 6) % 7; // Mon=0 ... Sun=6
  return addDays(iso, -day);
}

export const weekEnd = (iso: string = toISODate()) => addDays(weekStart(iso), 6);

/** First day of the month, `n` months away from `iso`'s month. */
export function addMonths(iso: string, n: number): string {
  const d = parseISO(monthStart(iso));
  d.setMonth(d.getMonth() + n);
  return toISODate(d);
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export function monthLabel(iso: string): string {
  return `${MONTHS[parseISO(iso).getMonth()]} ${parseISO(iso).getFullYear()}`;
}

import { MilkSession } from '../db/database';

export const SESSION_LABEL: Record<MilkSession, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

export const SESSION_OPTIONS: { value: MilkSession; label: string }[] = [
  { value: 'morning', label: SESSION_LABEL.morning },
  { value: 'afternoon', label: SESSION_LABEL.afternoon },
];

/** Best guess of the current session from the clock. */
export function currentSession(d: Date = new Date()): MilkSession {
  const h = d.getHours();
  return h < 11 ? 'morning' : 'afternoon';
}

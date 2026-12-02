import { BreedingEvent, Cow, HealthRecord } from '../db/database';
import { daysBetween } from './dates';

export type AlertKind = 'withdrawal' | 'calving' | 'dry_off' | 'heat_check';

export interface FarmAlert {
  key: string;
  kind: AlertKind;
  cowId: number;
  tag: string;
  title: string;
  detail: string;
  /** 3 = urgent (red), 2 = soon (orange), 1 = upcoming (blue) */
  severity: 1 | 2 | 3;
}

const HEAT_CHECK_DAY = 21;

const when = (diff: number, unit = 'day') =>
  diff < 0
    ? `${-diff} ${unit}${diff === -1 ? '' : 's'} overdue`
    : diff === 0
    ? 'today'
    : `in ${diff} ${unit}${diff === 1 ? '' : 's'}`;

export function buildAlerts(args: {
  today: string;
  allCows: Cow[];
  events: BreedingEvent[];
  withdrawals: HealthRecord[];
}): FarmAlert[] {
  const { today, allCows, events, withdrawals } = args;
  const cowById = new Map(allCows.map((c) => [c.id, c]));
  const out: FarmAlert[] = [];

  // 1) Active milk withdrawals (one alert per cow, latest end date wins).
  const wdByCow = new Map<number, HealthRecord>();
  withdrawals.forEach((w) => {
    const cur = wdByCow.get(w.cow_id);
    if (!cur || (w.withdrawal_end_date ?? '') > (cur.withdrawal_end_date ?? '')) wdByCow.set(w.cow_id, w);
  });
  wdByCow.forEach((w, cowId) => {
    const cow = cowById.get(cowId);
    if (!cow) return;
    out.push({
      key: `wd-${w.id}`,
      kind: 'withdrawal',
      cowId,
      tag: cow.tag_number,
      title: 'ANTIBIOTIC WITHHOLD - DO NOT MIX',
      detail: `${w.diagnosis}${w.medication ? ` (${w.medication})` : ''} - until ${w.withdrawal_end_date}`,
      severity: 3,
    });
  });

  // Group events per cow, oldest -> newest.
  const byCow = new Map<number, BreedingEvent[]>();
  [...events]
    .sort((a, b) => (a.event_date === b.event_date ? a.id - b.id : a.event_date < b.event_date ? -1 : 1))
    .forEach((e) => byCow.set(e.cow_id, [...(byCow.get(e.cow_id) ?? []), e]));

  byCow.forEach((list, cowId) => {
    const cow = cowById.get(cowId);
    if (!cow || cow.status === 'sold' || cow.status === 'deceased') return;

    // 2) 21-day heat check: most recent event is an insemination 18-24 days ago.
    const last = list[list.length - 1];
    if (last.event_type === 'insemination') {
      const d = daysBetween(last.event_date, today);
      if (d >= HEAT_CHECK_DAY - 3 && d <= HEAT_CHECK_DAY + 3) {
        const diff = HEAT_CHECK_DAY - d; // >0 upcoming, 0 today, <0 overdue
        out.push({
          key: `heat-${last.id}`,
          kind: 'heat_check',
          cowId,
          tag: cow.tag_number,
          title: '21-day heat check',
          detail: `Inseminated ${last.event_date} - ${when(diff)}`,
          severity: diff <= 0 ? 2 : 1,
        });
      }
    }

    // Helper: newest event carrying a given date field with no calving/abortion after it.
    const open = (field: 'expected_calving_date' | 'dry_off_date') => {
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i][field]) {
          const closed = list.slice(i + 1).some((e) => e.event_type === 'calving' || e.event_type === 'abortion');
          return closed ? null : list[i];
        }
      }
      return null;
    };

    // 3) Calving due within 14 days (or up to 14 days overdue).
    const cal = open('expected_calving_date');
    if (cal) {
      const diff = daysBetween(today, cal.expected_calving_date!);
      if (diff <= 14 && diff >= -14) {
        out.push({
          key: `calv-${cal.id}`,
          kind: 'calving',
          cowId,
          tag: cow.tag_number,
          title: 'Calving due',
          detail: `Expected ${cal.expected_calving_date} - ${when(diff)}`,
          severity: diff <= 3 ? 3 : 2,
        });
      }
    }

    // 4) Dry-off within 7 days (or overdue up to 30 days) for cows still lactating.
    const dry = open('dry_off_date');
    if (dry && cow.status === 'lactating') {
      const diff = daysBetween(today, dry.dry_off_date!);
      if (diff <= 7 && diff >= -30) {
        out.push({
          key: `dry-${dry.id}`,
          kind: 'dry_off',
          cowId,
          tag: cow.tag_number,
          title: 'Dry-off due',
          detail: `Planned ${dry.dry_off_date} - ${when(diff)}`,
          severity: diff <= 0 ? 2 : 1,
        });
      }
    }
  });

  return out.sort((a, b) => b.severity - a.severity || a.tag.localeCompare(b.tag));
}

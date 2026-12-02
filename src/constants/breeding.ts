import { BreedingEventType } from '../db/database';

export const EVENT_LABEL: Record<BreedingEventType, string> = {
  heat: 'Heat',
  insemination: 'AI / Mating',
  pregnancy_check: 'Pregnancy check',
  dry_off: 'Dry off',
  calving: 'Calving',
  abortion: 'Abortion',
};

export const EVENT_OPTIONS = (Object.keys(EVENT_LABEL) as BreedingEventType[]).map((value) => ({
  value,
  label: EVENT_LABEL[value],
}));

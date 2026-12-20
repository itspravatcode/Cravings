import type { DayOfWeek } from './types';

export const DAYS: { value: DayOfWeek; short: string; letter: string }[] = [
  { value: 'MONDAY', short: 'Mon', letter: 'M' },
  { value: 'TUESDAY', short: 'Tue', letter: 'T' },
  { value: 'WEDNESDAY', short: 'Wed', letter: 'W' },
  { value: 'THURSDAY', short: 'Thu', letter: 'T' },
  { value: 'FRIDAY', short: 'Fri', letter: 'F' },
  { value: 'SATURDAY', short: 'Sat', letter: 'S' },
  { value: 'SUNDAY', short: 'Sun', letter: 'S' },
];

export const EVERY_DAY = DAYS.map((d) => d.value);
export const WEEKDAYS = EVERY_DAY.slice(0, 5);

/** The weekday of a date on this phone. */
export function dayOf(d: Date): DayOfWeek {
  return DAYS[(d.getDay() + 6) % 7].value;
}

/** "Every day" / "Weekdays" / "Mon, Wed" */
export function describeDays(days: DayOfWeek[]): string {
  if (days.length === 7) return 'Every day';
  if (days.length === 5 && WEEKDAYS.every((d) => days.includes(d))) return 'Weekdays';
  if (days.length === 2 && days.includes('SATURDAY') && days.includes('SUNDAY')) return 'Weekends';
  return DAYS.filter((d) => days.includes(d.value)).map((d) => d.short).join(', ');
}

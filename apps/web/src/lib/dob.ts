import type { RawFormState } from './formTypes.ts';

export function parseDobIso(raw: Pick<RawFormState, 'dobDay' | 'dobMonth' | 'dobYear'>): string | null {
  const day = Number(raw.dobDay);
  const month = Number(raw.dobMonth);
  const year = Number(raw.dobYear);
  if (!Number.isInteger(day) || !Number.isInteger(month) || !Number.isInteger(year)) {
    return null;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const date = new Date(`${iso}T00:00:00Z`);
  const roundTrips =
    date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day;
  return roundTrips ? iso : null;
}

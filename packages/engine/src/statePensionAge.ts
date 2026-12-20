import type { StatePensionAgeRow } from 'shared';

export function lookupStatePensionAge(
  dob: string,
  table: StatePensionAgeRow[],
): { years: number; months: number } {
  const row = table.find(
    (r) => (r.dobFrom === null || dob >= r.dobFrom) && (r.dobTo === null || dob <= r.dobTo),
  );
  if (!row) {
    throw new Error(`No State Pension age row matches date of birth ${dob}`);
  }
  return { years: row.years, months: row.months };
}

export function statePensionAgeFractional(
  dob: string,
  table: StatePensionAgeRow[],
  shiftMonths: number,
): number {
  const { years, months } = lookupStatePensionAge(dob, table);
  return years + (months + shiftMonths) / 12;
}

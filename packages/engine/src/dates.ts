function parseIsoDate(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function addMonthsUtc(year: number, month: number, day: number, monthsToAdd: number) {
  const totalMonths = (month - 1) + monthsToAdd;
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const clampedDay = Math.min(day, daysInMonth(targetYear, targetMonth + 1));
  return Date.UTC(targetYear, targetMonth, clampedDay);
}

/**
 * Age in whole years, counting a birthday as reached on its calendar date.
 */
export function ageInCompletedYears(dob: string, today: string): number {
  const d = parseIsoDate(dob);
  const t = parseIsoDate(today);
  let years = t.year - d.year;
  if (t.month < d.month || (t.month === d.month && t.day < d.day)) {
    years -= 1;
  }
  return years;
}

/**
 * Age in years as a real number: whole completed months since birth, plus the
 * fraction of the current (partial) month elapsed. Used for month-count math
 * in the engine (N, K1, K2), which rounds to the nearest month anyway.
 */
export function ageInYearsFractional(dob: string, today: string): number {
  const d = parseIsoDate(dob);
  const t = parseIsoDate(today);
  const todayMs = Date.UTC(t.year, t.month - 1, t.day);

  let months = (t.year - d.year) * 12 + (t.month - d.month);
  if (t.day < d.day) {
    months -= 1;
  }

  const monthiversaryMs = addMonthsUtc(d.year, d.month, d.day, months);
  const nextMonthiversaryMs = addMonthsUtc(d.year, d.month, d.day, months + 1);

  const msPerDay = 24 * 60 * 60 * 1000;
  const daysSinceMonthiversary = (todayMs - monthiversaryMs) / msPerDay;
  const daysInSpan = (nextMonthiversaryMs - monthiversaryMs) / msPerDay;
  const fraction = daysSinceMonthiversary / daysInSpan;

  return (months + fraction) / 12;
}

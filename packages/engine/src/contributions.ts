export type EarningsBasis = 'qualifying_earnings' | 'full_salary';

export function earningsBase(
  salary: number,
  basis: EarningsBasis,
  lowerLimit: number,
  upperLimit: number,
): number {
  if (basis === 'full_salary') {
    return salary;
  }
  return Math.max(0, Math.min(salary, upperLimit) - lowerLimit);
}

export function ownGrossAnnual(ownPercent: number, base: number): number {
  return (ownPercent / 100) * base;
}

export function ownTakeHomeAnnual(grossAnnual: number): number {
  return 0.8 * grossAnnual;
}

export function matchPercent(
  ownPercent: number,
  ratio: number,
  capPercent: number,
  enabled: boolean,
): number {
  if (!enabled) {
    return 0;
  }
  return Math.min(ownPercent * ratio, capPercent);
}

export function employerAnnual(fixedPercent: number, matched: number, base: number): number {
  return ((fixedPercent + matched) / 100) * base;
}

export function monthlyContribution(ownGross: number, employerGross: number): number {
  return (ownGross + employerGross) / 12;
}

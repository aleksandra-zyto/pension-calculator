function bisectSmallestAboveThreshold(
  lo: number,
  hi: number,
  f: (x: number) => number,
  threshold: number,
  iterations: number,
): number {
  if (f(lo) >= threshold) {
    return lo;
  }
  let a = lo;
  let b = hi;
  for (let i = 0; i < iterations; i++) {
    const mid = (a + b) / 2;
    if (f(mid) >= threshold) {
      b = mid;
    } else {
      a = mid;
    }
  }
  return b;
}

/**
 * Largest x with x <= salary and x + employerAnnualAt(x) <= annualAllowance.
 * employerAnnualAt is assumed non-decreasing in x.
 */
export function findXMax(
  salary: number,
  employerAnnualAt: (x: number) => number,
  annualAllowance: number,
): number {
  const feasible = (x: number) => x + employerAnnualAt(x) <= annualAllowance;
  if (feasible(salary)) {
    return salary;
  }
  let lo = 0;
  let hi = salary;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (feasible(mid)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return lo;
}

export type SolverStatus = 'on_track' | 'short' | 'unreachable';

export interface SolveExtraContributionResult {
  status: SolverStatus;
  xStar: number | null;
  extraOwnGrossAnnual: number | null;
  extraTakeHomeMonthly: number | null;
  extraIntoPotMonthly: number | null;
}

export function solveExtraContribution(params: {
  xCurrent: number;
  potAtContribution: (x: number) => number;
  employerAnnualAt: (x: number) => number;
  requiredPot: number;
  salary: number;
  annualAllowance: number;
}): SolveExtraContributionResult {
  const { xCurrent, potAtContribution, employerAnnualAt, requiredPot, salary, annualAllowance } =
    params;

  if (potAtContribution(xCurrent) >= requiredPot) {
    const xStar = bisectSmallestAboveThreshold(0, xCurrent, potAtContribution, requiredPot, 60);
    return {
      status: 'on_track',
      xStar,
      extraOwnGrossAnnual: 0,
      extraTakeHomeMonthly: 0,
      extraIntoPotMonthly: 0,
    };
  }

  const xMax = findXMax(salary, employerAnnualAt, annualAllowance);

  if (potAtContribution(xMax) < requiredPot) {
    return {
      status: 'unreachable',
      xStar: null,
      extraOwnGrossAnnual: null,
      extraTakeHomeMonthly: null,
      extraIntoPotMonthly: null,
    };
  }

  const xStar = bisectSmallestAboveThreshold(xCurrent, xMax, potAtContribution, requiredPot, 60);
  const extraOwnGrossAnnual = xStar - xCurrent;
  const extraTakeHomeMonthly = (0.8 * extraOwnGrossAnnual) / 12;
  const extraIntoPotMonthly =
    (xStar + employerAnnualAt(xStar) - xCurrent - employerAnnualAt(xCurrent)) / 12;

  return {
    status: 'short',
    xStar,
    extraOwnGrossAnnual,
    extraTakeHomeMonthly,
    extraIntoPotMonthly,
  };
}

import type { AssumptionsConfig, EngineInput } from 'shared';
import { earningsBase, employerAnnual, matchPercent } from './contributions.ts';
import { findXMax } from './solver.ts';

/**
 * The largest own-contribution percentage (of the earnings base) that stays
 * within the annual allowance, clamped to 100%.
 */
export function maxFeasibleOwnContributionPercent(
  input: EngineInput,
  assumptions: AssumptionsConfig,
): number {
  const basis = input.earningsBasis ?? 'qualifying_earnings';
  const B = earningsBase(
    input.salary,
    basis,
    assumptions.pension.autoEnrolment.lowerLimit,
    assumptions.pension.autoEnrolment.upperLimit,
  );
  if (B <= 0) {
    return 0;
  }

  const employerAnnualAt = (x: number) => {
    const ownPercentAtX = (x / B) * 100;
    const match = matchPercent(
      ownPercentAtX,
      input.employerMatch.ratio ?? 1,
      input.employerMatch.capPercent ?? 0,
      input.employerMatch.enabled,
    );
    return employerAnnual(input.employerFixedPercent, match, B);
  };

  const xMax = findXMax(input.salary, employerAnnualAt, assumptions.pension.annualAllowance);
  return Math.min(100, (xMax / B) * 100);
}

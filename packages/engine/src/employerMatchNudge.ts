import type { AssumptionsConfig, EngineInput } from 'shared';
import { earningsBase } from './contributions.ts';

export interface EmployerMatchNudge {
  unclaimedAnnual: number;
  unclaimedMonthly: number;
  ownPercentNeededToClaimInFull: number;
}

/**
 * Employer money being left unclaimed, when matching is enabled and the
 * user's own percentage times the ratio is below the cap. Null when
 * matching is off or the cap is already fully claimed.
 */
export function employerMatchNudge(
  input: EngineInput,
  assumptions: AssumptionsConfig,
): EmployerMatchNudge | null {
  if (!input.employerMatch.enabled) {
    return null;
  }

  const cap = input.employerMatch.capPercent ?? 0;
  const ratio = input.employerMatch.ratio ?? 1;
  const claimedMatchPercent = Math.min(input.ownContributionPercent * ratio, cap);

  if (claimedMatchPercent >= cap) {
    return null;
  }

  const basis = input.earningsBasis ?? 'qualifying_earnings';
  const B = earningsBase(
    input.salary,
    basis,
    assumptions.pension.autoEnrolment.lowerLimit,
    assumptions.pension.autoEnrolment.upperLimit,
  );

  const unclaimedPercent = cap - claimedMatchPercent;
  const unclaimedAnnual = (unclaimedPercent / 100) * B;

  return {
    unclaimedAnnual,
    unclaimedMonthly: unclaimedAnnual / 12,
    ownPercentNeededToClaimInFull: cap / ratio,
  };
}

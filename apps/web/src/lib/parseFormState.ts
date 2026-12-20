import type { EngineInput } from 'shared';
import { parseDobIso } from './dob.ts';
import type { RawFormState } from './formTypes.ts';

export function parseFormState(raw: RawFormState): EngineInput {
  const dob = parseDobIso(raw);
  if (dob === null) {
    throw new Error('parseFormState called with an invalid date of birth');
  }
  if (raw.region === '') {
    throw new Error('parseFormState called with no region selected');
  }

  const targetIncomeAmount = Number(raw.targetIncomeAmount);
  const targetIncomeAnnual = raw.targetIncomePeriod === 'month' ? targetIncomeAmount * 12 : targetIncomeAmount;

  return {
    dob,
    region: raw.region,
    salary: Number(raw.salary),
    currentPot: Number(raw.currentPot),
    ownContributionPercent: Number(raw.ownContributionPercent),
    employerFixedPercent: Number(raw.employerFixedPercent),
    employerMatch: raw.employerMatchEnabled
      ? {
          enabled: true,
          capPercent: Number(raw.employerMatchCapPercent),
          ratio: Number(raw.employerMatchRatio),
        }
      : { enabled: false },
    retirementAge: Number(raw.retirementAge),
    targetIncomeAnnual,
    planEndAge: raw.planEndAge.trim() === '' ? undefined : Number(raw.planEndAge),
    earningsBasis: raw.earningsBasis,
    inflationOverride: raw.inflation.trim() === '' ? undefined : Number(raw.inflation),
    annualFeeOverride: raw.annualFee.trim() === '' ? undefined : Number(raw.annualFee),
    growthOverrides: {
      cautious: raw.growthCautious.trim() === '' ? undefined : Number(raw.growthCautious),
      central: raw.growthCentral.trim() === '' ? undefined : Number(raw.growthCentral),
      optimistic: raw.growthOptimistic.trim() === '' ? undefined : Number(raw.growthOptimistic),
    },
  };
}

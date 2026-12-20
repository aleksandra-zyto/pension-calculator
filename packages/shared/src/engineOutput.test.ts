import { describe, expect, it } from 'vitest';
import { projectionResultSchema } from './engineOutput.ts';

function validResult() {
  const phase = { targetNetAnnual: 25000, statePensionAnnual: 12547.6, withdrawalAnnual: 20000, incomeTaxAnnual: 3000 };
  const scenario = {
    id: 'central' as const,
    nominalGrowth: 0.05,
    realReturn: 0.03,
    statePensionAge: 67,
    requiredPot: 400000,
    projectedPotAtRetirement: 450000,
    gapAtRetirement: -50000,
    status: 'on_track' as const,
    extraTakeHomeMonthly: 0,
    extraIntoPotMonthly: 0,
    requiredOwnGrossAnnual: 1500,
    depletionAge: null,
    incomeBreakdown: { phase2: phase },
    series: { ages: [45, 46, 47], projected: [10000, 11000, 12000], required: [10000, 11000, 12000] },
  };
  return {
    currentAge: 45,
    takeHomeEstimateAnnual: 32000,
    scenarios: [
      { ...scenario, id: 'cautious' as const },
      scenario,
      { ...scenario, id: 'optimistic' as const },
    ],
  };
}

describe('projectionResultSchema', () => {
  it('parses a valid result', () => {
    expect(projectionResultSchema.safeParse(validResult()).success).toBe(true);
  });

  it('rejects a scenarios array with fewer than 3 entries', () => {
    const result = validResult();
    result.scenarios = result.scenarios.slice(0, 2);
    expect(projectionResultSchema.safeParse(result).success).toBe(false);
  });

  it('rejects an unknown status', () => {
    const result = validResult();
    // @ts-expect-error intentionally invalid for the test
    result.scenarios[0].status = 'all_good';
    expect(projectionResultSchema.safeParse(result).success).toBe(false);
  });
});

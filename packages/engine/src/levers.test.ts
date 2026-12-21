import type { AssumptionsConfig, EngineInput } from 'shared';
import { describe, expect, it } from 'vitest';
import { computeLevers } from './levers.ts';

const TODAY = '2026-12-20';

function fixtureAssumptions(): AssumptionsConfig {
  return {
    version: 'test-1',
    validFrom: '2026-04-06',
    asOf: '2026-12-20',
    economics: {
      inflation: 0.02,
      annualFee: 0.005,
      defaultPlanEndAge: 95,
      minimumIncomeStandardGrossAnnual: 31500,
      scenarios: [
        { id: 'cautious', nominalGrowth: 0.02, statePensionAgeShiftMonths: 12 },
        { id: 'central', nominalGrowth: 0.05, statePensionAgeShiftMonths: 0 },
        { id: 'optimistic', nominalGrowth: 0.08, statePensionAgeShiftMonths: 0 },
      ],
    },
    pension: {
      statePensionWeekly: 241.3,
      weeksPerYear: 52,
      minimumRetirementAge: 57,
      maximumRetirementAge: 75,
      taxFreeFraction: 0.25,
      annualAllowance: 60000,
      lumpSumAllowanceWarnPot: 1073100,
      reliefRate: 0.2,
      autoEnrolment: { lowerLimit: 6240, upperLimit: 50270, trigger: 10000 },
    },
    tax: {
      personalAllowance: 12570,
      regions: {
        rest_of_uk: [
          { upTo: 50270, rate: 0.2 },
          { upTo: 125140, rate: 0.4 },
          { upTo: null, rate: 0.45 },
        ],
        scotland: [{ upTo: null, rate: 0.19 }],
      },
    },
    statePensionAgeTable: [{ dobFrom: null, dobTo: null, years: 67, months: 0 }],
    sources: [],
  };
}

function fixtureInput(overrides: Partial<EngineInput> = {}): EngineInput {
  return {
    dob: '1980-06-15',
    region: 'rest_of_uk',
    salary: 40000,
    currentPot: 10000,
    ownContributionPercent: 2,
    employerFixedPercent: 3,
    employerMatch: { enabled: false },
    retirementAge: 67,
    targetIncomeAnnual: 25000,
    ...overrides,
  };
}

describe('computeLevers - retire later', () => {
  it('offers retirement age +1 through +5 when within bounds', () => {
    const { retireLater } = computeLevers(fixtureInput(), fixtureAssumptions(), TODAY, 'central');
    expect(retireLater.map((l) => l.yearsLater)).toEqual([1, 2, 3, 4, 5]);
    expect(retireLater.map((l) => l.retirementAge)).toEqual([68, 69, 70, 71, 72]);
  });

  it('stops before exceeding the maximum retirement age', () => {
    const { retireLater } = computeLevers(fixtureInput({ retirementAge: 73 }), fixtureAssumptions(), TODAY, 'central');
    expect(retireLater.map((l) => l.retirementAge)).toEqual([74, 75]);
  });

  it('closes some of the gap at each later retirement age, never reopening it', () => {
    const { retireLater } = computeLevers(fixtureInput(), fixtureAssumptions(), TODAY, 'central');
    for (let i = 1; i < retireLater.length; i++) {
      expect(retireLater[i].gapAtRetirement).toBeLessThanOrEqual(retireLater[i - 1].gapAtRetirement);
    }
  });

  it('reports a positive gap reduction relative to the baseline retirement age', () => {
    const { retireLater } = computeLevers(fixtureInput(), fixtureAssumptions(), TODAY, 'central');
    expect(retireLater[0].gapReduction).toBeGreaterThan(0);
  });
});

describe('computeLevers - lower target', () => {
  it('offers target reductions of 10%, 20% and 30%', () => {
    const { lowerTarget } = computeLevers(fixtureInput(), fixtureAssumptions(), TODAY, 'central');
    expect(lowerTarget.map((l) => l.percentReduction)).toEqual([10, 20, 30]);
    expect(lowerTarget[0].targetIncomeAnnual).toBeCloseTo(22500, 6);
  });

  it('closes some of the gap at each lower target, never reopening it', () => {
    const { lowerTarget } = computeLevers(fixtureInput(), fixtureAssumptions(), TODAY, 'central');
    for (let i = 1; i < lowerTarget.length; i++) {
      expect(lowerTarget[i].gapAtRetirement).toBeLessThanOrEqual(lowerTarget[i - 1].gapAtRetirement);
    }
  });

  it('stops reductions that would fall below the full State Pension amount', () => {
    const { lowerTarget } = computeLevers(
      fixtureInput({ targetIncomeAnnual: 13500 }),
      fixtureAssumptions(),
      TODAY,
      'central',
    );
    // Full State Pension here is 241.30 * 52 = £12,547.60; a 10% cut from £13,500 is
    // £12,150, already below it, so no reduction steps should be offered.
    expect(lowerTarget).toEqual([]);
  });
});

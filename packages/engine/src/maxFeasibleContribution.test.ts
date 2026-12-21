import type { AssumptionsConfig, EngineInput } from 'shared';
import { describe, expect, it } from 'vitest';
import { maxFeasibleOwnContributionPercent } from './maxFeasibleContribution.ts';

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
        rest_of_uk: [{ upTo: null, rate: 0.2 }],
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
    ownContributionPercent: 5,
    employerFixedPercent: 3,
    employerMatch: { enabled: false },
    retirementAge: 67,
    targetIncomeAnnual: 25000,
    ...overrides,
  };
}

describe('maxFeasibleOwnContributionPercent', () => {
  it('is 100 when the earnings base and allowance comfortably allow full contribution', () => {
    const pct = maxFeasibleOwnContributionPercent(fixtureInput({ earningsBasis: 'qualifying_earnings' }), fixtureAssumptions());
    expect(pct).toBeCloseTo(100, 6);
  });

  it('is capped at 100 even if the annual allowance would allow more in pounds', () => {
    // Full salary basis with a huge salary: the £60k allowance binds well below 100% of salary,
    // but expressed as a percent of the (very large) base it's still clamped to 100.
    const pct = maxFeasibleOwnContributionPercent(
      fixtureInput({ earningsBasis: 'full_salary', salary: 1_000_000 }),
      fixtureAssumptions(),
    );
    expect(pct).toBeLessThanOrEqual(100);
  });

  it('is lower when the annual allowance binds before 100% of the earnings base', () => {
    // Qualifying earnings base for £40,000 salary is £33,760; the £60k allowance alone wouldn't
    // bind here, but a much smaller allowance would force a lower feasible percent. The fixed 3%
    // employer contribution (£1,012.80) also eats into the allowance headroom.
    const assumptions = fixtureAssumptions();
    assumptions.pension.annualAllowance = 10000;
    const pct = maxFeasibleOwnContributionPercent(fixtureInput(), assumptions);
    expect(pct).toBeLessThan(100);
    expect(pct).toBeCloseTo(((10000 - 0.03 * 33760) / 33760) * 100, 0);
  });

  it('is zero when the earnings base is zero', () => {
    const pct = maxFeasibleOwnContributionPercent(fixtureInput({ salary: 1000 }), fixtureAssumptions());
    expect(pct).toBe(0);
  });
});

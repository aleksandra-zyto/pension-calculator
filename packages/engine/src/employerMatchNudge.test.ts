import type { AssumptionsConfig, EngineInput } from 'shared';
import { describe, expect, it } from 'vitest';
import { employerMatchNudge } from './employerMatchNudge.ts';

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
    ownContributionPercent: 2,
    employerFixedPercent: 3,
    employerMatch: { enabled: true, capPercent: 5, ratio: 1 },
    retirementAge: 67,
    targetIncomeAnnual: 25000,
    ...overrides,
  };
}

describe('employerMatchNudge', () => {
  it('is null when matching is disabled', () => {
    expect(
      employerMatchNudge(fixtureInput({ employerMatch: { enabled: false } }), fixtureAssumptions()),
    ).toBeNull();
  });

  it('is null when already claiming the full match cap', () => {
    expect(
      employerMatchNudge(
        fixtureInput({ ownContributionPercent: 5, employerMatch: { enabled: true, capPercent: 5, ratio: 1 } }),
        fixtureAssumptions(),
      ),
    ).toBeNull();
  });

  it('is null when contributing above the cap (ratio makes claimed match exceed it)', () => {
    expect(
      employerMatchNudge(
        fixtureInput({ ownContributionPercent: 10, employerMatch: { enabled: true, capPercent: 5, ratio: 1 } }),
        fixtureAssumptions(),
      ),
    ).toBeNull();
  });

  it('computes the unclaimed employer money and the percent needed to claim it in full', () => {
    // Qualifying earnings base for £40,000 salary is £33,760.
    // own 2% * ratio 1 = 2% claimed match; cap is 5%, so 3% is unclaimed.
    const result = employerMatchNudge(fixtureInput(), fixtureAssumptions());
    expect(result).not.toBeNull();
    const { unclaimedAnnual, unclaimedMonthly, ownPercentNeededToClaimInFull } = result!;
    expect(unclaimedAnnual).toBeCloseTo(0.03 * 33760, 6);
    expect(unclaimedMonthly).toBeCloseTo((0.03 * 33760) / 12, 6);
    expect(ownPercentNeededToClaimInFull).toBeCloseTo(5, 6);
  });

  it('accounts for the match ratio', () => {
    // ratio 0.5: own 2% * 0.5 = 1% claimed; cap 5%, so 4% unclaimed; needs 10% own to claim in full.
    const result = employerMatchNudge(
      fixtureInput({ employerMatch: { enabled: true, capPercent: 5, ratio: 0.5 } }),
      fixtureAssumptions(),
    );
    expect(result).not.toBeNull();
    expect(result!.ownPercentNeededToClaimInFull).toBeCloseTo(10, 6);
    expect(result!.unclaimedAnnual).toBeCloseTo(0.04 * 33760, 6);
  });
});

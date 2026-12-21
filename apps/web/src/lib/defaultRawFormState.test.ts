import type { AssumptionsConfig } from 'shared';
import { describe, expect, it } from 'vitest';
import { defaultRawFormState } from './defaultRawFormState.ts';

function fixtureAssumptions(): AssumptionsConfig {
  return {
    version: 'test-1',
    validFrom: '2026-04-06',
    validTo: '2027-04-05',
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

describe('defaultRawFormState', () => {
  it('defaults the employer fixed percent to 3', () => {
    expect(defaultRawFormState(fixtureAssumptions()).employerFixedPercent).toBe('3');
  });

  it('defaults the plan-end age from the assumptions config', () => {
    expect(defaultRawFormState(fixtureAssumptions()).planEndAge).toBe('95');
  });

  it('defaults the growth, inflation and fee fields from the assumptions config', () => {
    const raw = defaultRawFormState(fixtureAssumptions());
    expect(raw.growthCautious).toBe('0.02');
    expect(raw.growthCentral).toBe('0.05');
    expect(raw.growthOptimistic).toBe('0.08');
    expect(raw.inflation).toBe('0.02');
    expect(raw.annualFee).toBe('0.005');
  });

  it('leaves region unselected and dob/salary/pot blank', () => {
    const raw = defaultRawFormState(fixtureAssumptions());
    expect(raw.region).toBe('');
    expect(raw.dobDay).toBe('');
    expect(raw.salary).toBe('');
    expect(raw.currentPot).toBe('');
  });

  it('defaults the match ratio to 1 and basis to qualifying earnings', () => {
    const raw = defaultRawFormState(fixtureAssumptions());
    expect(raw.employerMatchRatio).toBe('1');
    expect(raw.earningsBasis).toBe('qualifying_earnings');
  });
});

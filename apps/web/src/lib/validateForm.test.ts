import type { AssumptionsConfig } from 'shared';
import { describe, expect, it } from 'vitest';
import type { RawFormState } from './formTypes.ts';
import { validateForm } from './validateForm.ts';

const TODAY = '2026-12-20';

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
        rest_of_uk: [
          { upTo: 50270, rate: 0.2 },
          { upTo: 125140, rate: 0.4 },
          { upTo: null, rate: 0.45 },
        ],
        scotland: [
          { upTo: 16537, rate: 0.19 },
          { upTo: 29526, rate: 0.2 },
          { upTo: 43662, rate: 0.21 },
          { upTo: 75000, rate: 0.42 },
          { upTo: 125140, rate: 0.45 },
          { upTo: null, rate: 0.48 },
        ],
      },
    },
    statePensionAgeTable: [{ dobFrom: null, dobTo: null, years: 67, months: 0 }],
    sources: [],
  };
}

function validRaw(overrides: Partial<RawFormState> = {}): RawFormState {
  return {
    dobDay: '15',
    dobMonth: '06',
    dobYear: '1980',
    region: 'rest_of_uk',
    salary: '40000',
    currentPot: '10000',
    ownContributionPercent: '5',
    employerFixedPercent: '3',
    employerMatchEnabled: true,
    employerMatchCapPercent: '5',
    employerMatchRatio: '1',
    retirementAge: '67',
    targetIncomeAmount: '25000',
    targetIncomePeriod: 'year',
    planEndAge: '95',
    earningsBasis: 'qualifying_earnings',
    inflation: '0.02',
    annualFee: '0.005',
    growthCautious: '0.02',
    growthCentral: '0.05',
    growthOptimistic: '0.08',
    ...overrides,
  };
}

describe('validateForm - valid input', () => {
  it('has no errors for a fully valid form', () => {
    const { errors } = validateForm(validRaw(), fixtureAssumptions(), TODAY);
    expect(errors).toEqual({});
  });
});

describe('validateForm - hard errors', () => {
  it('rejects an invalid date of birth', () => {
    const { errors } = validateForm(validRaw({ dobDay: '31', dobMonth: '02', dobYear: '1980' }), fixtureAssumptions(), TODAY);
    expect(errors.dob).toBeTruthy();
  });

  it('rejects a date of birth in the future', () => {
    const { errors } = validateForm(validRaw({ dobYear: '2027' }), fixtureAssumptions(), TODAY);
    expect(errors.dob).toBeTruthy();
  });

  it('rejects someone under 18', () => {
    const { errors } = validateForm(validRaw({ dobDay: '15', dobMonth: '06', dobYear: '2015' }), fixtureAssumptions(), TODAY);
    expect(errors.dob).toBeTruthy();
  });

  it('rejects a missing region', () => {
    const { errors } = validateForm(validRaw({ region: '' }), fixtureAssumptions(), TODAY);
    expect(errors.region).toBeTruthy();
  });

  it('rejects a zero salary', () => {
    const { errors } = validateForm(validRaw({ salary: '0' }), fixtureAssumptions(), TODAY);
    expect(errors.salary).toBeTruthy();
  });

  it('rejects a negative salary', () => {
    const { errors } = validateForm(validRaw({ salary: '-100' }), fixtureAssumptions(), TODAY);
    expect(errors.salary).toBeTruthy();
  });

  it('rejects a missing salary', () => {
    const { errors } = validateForm(validRaw({ salary: '' }), fixtureAssumptions(), TODAY);
    expect(errors.salary).toBeTruthy();
  });

  it('rejects a negative pension pot', () => {
    const { errors } = validateForm(validRaw({ currentPot: '-1' }), fixtureAssumptions(), TODAY);
    expect(errors.currentPot).toBeTruthy();
  });

  it('accepts a zero pension pot', () => {
    const { errors } = validateForm(validRaw({ currentPot: '0' }), fixtureAssumptions(), TODAY);
    expect(errors.currentPot).toBeUndefined();
  });

  it('rejects an own contribution percent over 100', () => {
    const { errors } = validateForm(validRaw({ ownContributionPercent: '101' }), fixtureAssumptions(), TODAY);
    expect(errors.ownContributionPercent).toBeTruthy();
  });

  it('rejects a negative own contribution percent', () => {
    const { errors } = validateForm(validRaw({ ownContributionPercent: '-1' }), fixtureAssumptions(), TODAY);
    expect(errors.ownContributionPercent).toBeTruthy();
  });

  it('rejects combined contributions above the £60,000 annual allowance', () => {
    const { errors } = validateForm(
      validRaw({
        earningsBasis: 'full_salary',
        salary: '1000000',
        ownContributionPercent: '80',
        employerFixedPercent: '50',
      }),
      fixtureAssumptions(),
      TODAY,
    );
    expect(errors.ownContributionPercent).toBeTruthy();
  });

  it('rejects an employer fixed percent over 100', () => {
    const { errors } = validateForm(validRaw({ employerFixedPercent: '150' }), fixtureAssumptions(), TODAY);
    expect(errors.employerFixedPercent).toBeTruthy();
  });

  it('rejects a match cap over 100', () => {
    const { errors } = validateForm(validRaw({ employerMatchCapPercent: '150' }), fixtureAssumptions(), TODAY);
    expect(errors.employerMatchCapPercent).toBeTruthy();
  });

  it('rejects a retirement age below 57', () => {
    const { errors } = validateForm(validRaw({ retirementAge: '56' }), fixtureAssumptions(), TODAY);
    expect(errors.retirementAge).toBeTruthy();
  });

  it('accepts a retirement age of exactly 57', () => {
    const { errors } = validateForm(validRaw({ retirementAge: '57' }), fixtureAssumptions(), TODAY);
    expect(errors.retirementAge).toBeUndefined();
  });

  it('rejects a retirement age above 75', () => {
    const { errors } = validateForm(validRaw({ retirementAge: '76' }), fixtureAssumptions(), TODAY);
    expect(errors.retirementAge).toBeTruthy();
  });

  it('rejects a retirement age at or below the current age', () => {
    // DOB 1980-06-15 -> current age 46 on 2026-12-20.
    const { errors } = validateForm(validRaw({ retirementAge: '57', dobYear: '1969' }), fixtureAssumptions(), TODAY);
    expect(errors.retirementAge).toBeTruthy();
  });

  it('rejects a zero target income', () => {
    const { errors } = validateForm(validRaw({ targetIncomeAmount: '0' }), fixtureAssumptions(), TODAY);
    expect(errors.targetIncomeAnnual).toBeTruthy();
  });

  it('rejects a missing target income', () => {
    const { errors } = validateForm(validRaw({ targetIncomeAmount: '' }), fixtureAssumptions(), TODAY);
    expect(errors.targetIncomeAnnual).toBeTruthy();
  });

  it('rejects a plan-end age not above the retirement age', () => {
    const { errors } = validateForm(validRaw({ planEndAge: '67', retirementAge: '67' }), fixtureAssumptions(), TODAY);
    expect(errors.planEndAge).toBeTruthy();
  });
});

describe('validateForm - warnings', () => {
  it('warns when salary is below the qualifying earnings lower limit', () => {
    const { warnings } = validateForm(validRaw({ salary: '5000' }), fixtureAssumptions(), TODAY);
    expect(warnings.salary).toBeTruthy();
  });

  it('warns when salary is below the auto-enrolment trigger', () => {
    const { warnings } = validateForm(validRaw({ salary: '9000' }), fixtureAssumptions(), TODAY);
    expect(warnings.salary).toBeTruthy();
  });

  it('warns when own contribution percent is above about 30%', () => {
    const { warnings } = validateForm(validRaw({ ownContributionPercent: '35' }), fixtureAssumptions(), TODAY);
    expect(warnings.ownContributionPercent).toBeTruthy();
  });

  it('warns when the pension pot looks like a likely typo (40x salary)', () => {
    const { warnings } = validateForm(validRaw({ currentPot: '2000000' }), fixtureAssumptions(), TODAY);
    expect(warnings.currentPot).toBeTruthy();
  });

  it('warns when the target income is below the full State Pension', () => {
    const { warnings } = validateForm(validRaw({ targetIncomeAmount: '5000' }), fixtureAssumptions(), TODAY);
    expect(warnings.targetIncomeAnnual).toBeTruthy();
  });

  it('warns when advanced real growth is negative', () => {
    const { warnings } = validateForm(
      validRaw({ growthCautious: '0.001', inflation: '0.05' }),
      fixtureAssumptions(),
      TODAY,
    );
    expect(warnings.growthCautious).toBeTruthy();
  });

  it('warns when the advanced fee is above growth', () => {
    const { warnings } = validateForm(
      validRaw({ growthCautious: '0.01', annualFee: '0.02' }),
      fixtureAssumptions(),
      TODAY,
    );
    expect(warnings.growthCautious).toBeTruthy();
  });

  it('has no warnings for an ordinary valid input', () => {
    // growthCautious is bumped from the real-world default (2%) because at 2%
    // growth, 0.5% fee and 2% inflation, the real return is genuinely
    // slightly negative - a true warning, not a bug - which would make this
    // "no warnings" baseline misleading.
    const { warnings } = validateForm(validRaw({ growthCautious: '0.03' }), fixtureAssumptions(), TODAY);
    expect(warnings).toEqual({});
  });
});

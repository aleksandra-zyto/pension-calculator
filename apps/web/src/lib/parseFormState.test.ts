import { describe, expect, it } from 'vitest';
import type { RawFormState } from './formTypes.ts';
import { parseFormState } from './parseFormState.ts';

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

describe('parseFormState', () => {
  it('converts day/month/year into an ISO date of birth', () => {
    expect(parseFormState(validRaw()).dob).toBe('1980-06-15');
  });

  it('pads single-digit day and month', () => {
    expect(parseFormState(validRaw({ dobDay: '5', dobMonth: '3' })).dob).toBe('1980-03-05');
  });

  it('passes through numeric fields', () => {
    const input = parseFormState(validRaw());
    expect(input.salary).toBe(40000);
    expect(input.currentPot).toBe(10000);
    expect(input.ownContributionPercent).toBe(5);
    expect(input.retirementAge).toBe(67);
  });

  it('converts a monthly target income to annual', () => {
    const input = parseFormState(validRaw({ targetIncomeAmount: '2000', targetIncomePeriod: 'month' }));
    expect(input.targetIncomeAnnual).toBe(24000);
  });

  it('leaves an annual target income unchanged', () => {
    const input = parseFormState(validRaw({ targetIncomeAmount: '25000', targetIncomePeriod: 'year' }));
    expect(input.targetIncomeAnnual).toBe(25000);
  });

  it('includes the match cap and ratio when matching is enabled', () => {
    const input = parseFormState(validRaw({ employerMatchEnabled: true, employerMatchCapPercent: '4', employerMatchRatio: '2' }));
    expect(input.employerMatch).toEqual({ enabled: true, capPercent: 4, ratio: 2 });
  });

  it('omits the match cap when matching is disabled', () => {
    const input = parseFormState(validRaw({ employerMatchEnabled: false }));
    expect(input.employerMatch.enabled).toBe(false);
    expect(input.employerMatch.capPercent).toBeUndefined();
  });

  it('passes through advanced overrides', () => {
    const input = parseFormState(validRaw());
    expect(input.planEndAge).toBe(95);
    expect(input.earningsBasis).toBe('qualifying_earnings');
    expect(input.inflationOverride).toBe(0.02);
    expect(input.annualFeeOverride).toBe(0.005);
    expect(input.growthOverrides).toEqual({ cautious: 0.02, central: 0.05, optimistic: 0.08 });
  });
});

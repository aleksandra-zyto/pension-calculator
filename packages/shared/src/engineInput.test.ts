import { describe, expect, it } from 'vitest';
import { engineInputSchema } from './engineInput.ts';

function validInput() {
  return {
    dob: '1980-06-15',
    region: 'rest_of_uk' as const,
    salary: 40000,
    currentPot: 10000,
    ownContributionPercent: 5,
    employerFixedPercent: 3,
    employerMatch: { enabled: true, capPercent: 5, ratio: 1 },
    retirementAge: 67,
    targetIncomeAnnual: 25000,
  };
}

describe('engineInputSchema', () => {
  it('parses a valid minimal input', () => {
    expect(engineInputSchema.safeParse(validInput()).success).toBe(true);
  });

  it('rejects a retirement age below 57', () => {
    const input = { ...validInput(), retirementAge: 56 };
    expect(engineInputSchema.safeParse(input).success).toBe(false);
  });

  it('rejects an invalid region', () => {
    const input = { ...validInput(), region: 'wales' };
    expect(engineInputSchema.safeParse(input).success).toBe(false);
  });

  it('rejects an own contribution percent above 100', () => {
    const input = { ...validInput(), ownContributionPercent: 150 };
    expect(engineInputSchema.safeParse(input).success).toBe(false);
  });

  it('accepts optional advanced overrides', () => {
    const input = {
      ...validInput(),
      planEndAge: 100,
      earningsBasis: 'full_salary' as const,
      inflationOverride: 0.03,
      growthOverrides: { cautious: 0.01 },
    };
    expect(engineInputSchema.safeParse(input).success).toBe(true);
  });
});

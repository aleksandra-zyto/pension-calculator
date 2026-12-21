import { describe, expect, it } from 'vitest';
import { assumptionsConfigSchema } from './assumptions.ts';

function validConfig() {
  return {
    version: '2026-27.1',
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
    statePensionAgeTable: [
      { dobFrom: null, dobTo: '1960-04-05', years: 66, months: 0 },
      { dobFrom: '1960-04-06', dobTo: '1960-05-05', years: 66, months: 1 },
      { dobFrom: '1978-04-06', dobTo: null, years: 68, months: 0 },
    ],
    sources: [{ key: 'statePensionWeekly', url: 'https://www.gov.uk/state-pension-age' }],
  };
}

describe('assumptionsConfigSchema', () => {
  it('parses a valid config', () => {
    const result = assumptionsConfigSchema.safeParse(validConfig());
    expect(result.success).toBe(true);
  });

  it('rejects a config missing the version field', () => {
    const config = validConfig() as Record<string, unknown>;
    delete config.version;
    const result = assumptionsConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });

  it('accepts a config with no validTo, for values with no fixed expiry', () => {
    const config = validConfig() as Record<string, unknown>;
    delete config.validTo;
    const result = assumptionsConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
  });

  it('rejects a config missing the minimum income standard', () => {
    const config = validConfig();
    // @ts-expect-error intentionally invalid for the test
    delete config.economics.minimumIncomeStandardGrossAnnual;
    const result = assumptionsConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });

  it('rejects inflation expressed as a string', () => {
    const config = validConfig();
    // @ts-expect-error intentionally invalid for the test
    config.economics.inflation = '2%';
    const result = assumptionsConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });

  it('rejects a scenarios list missing the central scenario', () => {
    const config = validConfig();
    config.economics.scenarios = config.economics.scenarios.filter((s) => s.id !== 'central');
    const result = assumptionsConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });

  it('rejects a tax band with a negative rate', () => {
    const config = validConfig();
    config.tax.regions.rest_of_uk[0].rate = -0.1;
    const result = assumptionsConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });

  it('rejects a statePensionAgeTable row with a non-ISO dobTo', () => {
    const config = validConfig();
    config.statePensionAgeTable[0].dobTo = '05/04/1960';
    const result = assumptionsConfigSchema.safeParse(config);
    expect(result.success).toBe(false);
  });
});

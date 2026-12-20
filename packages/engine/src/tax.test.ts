import type { TaxBand } from 'shared';
import { describe, expect, it } from 'vitest';
import { grossWithdrawalForNet, incomeTax } from './tax.ts';

const PERSONAL_ALLOWANCE = 12570;

const restOfUkBands: TaxBand[] = [
  { upTo: 50270, rate: 0.2 },
  { upTo: 125140, rate: 0.4 },
  { upTo: null, rate: 0.45 },
];

const scotlandBands: TaxBand[] = [
  { upTo: 16537, rate: 0.19 },
  { upTo: 29526, rate: 0.2 },
  { upTo: 43662, rate: 0.21 },
  { upTo: 75000, rate: 0.42 },
  { upTo: 125140, rate: 0.45 },
  { upTo: null, rate: 0.48 },
];

describe('incomeTax - rest of UK', () => {
  it('is zero at and below the personal allowance', () => {
    expect(incomeTax(0, PERSONAL_ALLOWANCE, restOfUkBands)).toBe(0);
    expect(incomeTax(PERSONAL_ALLOWANCE, PERSONAL_ALLOWANCE, restOfUkBands)).toBe(0);
  });

  it('taxes the top of the 20% band correctly', () => {
    expect(incomeTax(50270, PERSONAL_ALLOWANCE, restOfUkBands)).toBeCloseTo(7540, 6);
  });

  it('taxes one pound into the 40% band correctly', () => {
    expect(incomeTax(50271, PERSONAL_ALLOWANCE, restOfUkBands)).toBeCloseTo(7540.4, 6);
  });

  it('taxes the top of the 40% band correctly', () => {
    expect(incomeTax(125140, PERSONAL_ALLOWANCE, restOfUkBands)).toBeCloseTo(37488, 6);
  });

  it('taxes one pound into the 45% band correctly', () => {
    expect(incomeTax(125141, PERSONAL_ALLOWANCE, restOfUkBands)).toBeCloseTo(37488.45, 6);
  });
});

describe('incomeTax - Scotland', () => {
  it('taxes the top of the starter 19% band correctly', () => {
    expect(incomeTax(16537, PERSONAL_ALLOWANCE, scotlandBands)).toBeCloseTo(753.73, 6);
  });

  it('taxes the top of the basic 20% band correctly', () => {
    expect(incomeTax(29526, PERSONAL_ALLOWANCE, scotlandBands)).toBeCloseTo(3351.53, 6);
  });

  it('taxes the top of the intermediate 21% band correctly', () => {
    expect(incomeTax(43662, PERSONAL_ALLOWANCE, scotlandBands)).toBeCloseTo(6320.09, 6);
  });

  it('taxes the top of the higher 42% band correctly', () => {
    expect(incomeTax(75000, PERSONAL_ALLOWANCE, scotlandBands)).toBeCloseTo(19482.05, 6);
  });

  it('taxes the top of the advanced 45% band correctly', () => {
    expect(incomeTax(125140, PERSONAL_ALLOWANCE, scotlandBands)).toBeCloseTo(42045.05, 6);
  });

  it('taxes one pound into the top 48% band correctly', () => {
    expect(incomeTax(125141, PERSONAL_ALLOWANCE, scotlandBands)).toBeCloseTo(42045.53, 6);
  });
});

describe('grossWithdrawalForNet - hand-checked case', () => {
  // Hand-checked case 2 from CLAUDE.md: net target £30,000, rest of UK,
  // State Pension £12,547.60.
  const SP = 12547.6;
  const target = 30000;

  it('returns the gross withdrawal needed with 25% tax-free cash', () => {
    const w = grossWithdrawalForNet(target, SP, PERSONAL_ALLOWANCE, restOfUkBands, 0.25);
    expect(w).toBeCloseTo(20526.96, 1);
  });

  it('returns the gross withdrawal needed with nothing tax-free', () => {
    const w = grossWithdrawalForNet(target, SP, PERSONAL_ALLOWANCE, restOfUkBands, 0);
    expect(w).toBeCloseTo(21809.9, 1);
  });

  it('returns zero when the State Pension alone already meets the target', () => {
    const w = grossWithdrawalForNet(10000, 12547.6, PERSONAL_ALLOWANCE, restOfUkBands, 0.25);
    expect(w).toBe(0);
  });
});

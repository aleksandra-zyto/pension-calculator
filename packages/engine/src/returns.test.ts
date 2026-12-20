import { describe, expect, it } from 'vitest';
import { monthlyRate, realAnnualReturn } from './returns.ts';

describe('realAnnualReturn', () => {
  it('computes the Fisher-style real return from nominal growth, inflation and fee', () => {
    // (1 + 0.05 - 0.005) / (1 + 0.02) - 1
    const r = realAnnualReturn(0.05, 0.02, 0.005);
    expect(r).toBeCloseTo((1 + 0.05 - 0.005) / 1.02 - 1, 10);
  });

  it('can be exactly zero when growth minus fee equals inflation', () => {
    const r = realAnnualReturn(0.025, 0.02, 0.005);
    expect(r).toBeCloseTo(0, 10);
  });

  it('can be negative when fees and inflation outpace growth', () => {
    const r = realAnnualReturn(0.02, 0.02, 0.01);
    expect(r).toBeLessThan(0);
  });
});

describe('monthlyRate', () => {
  it('returns zero monthly rate for a zero annual rate', () => {
    expect(monthlyRate(0)).toBeCloseTo(0, 10);
  });

  it('compounds to the annual rate over 12 months', () => {
    const annual = 0.06;
    const monthly = monthlyRate(annual);
    expect(Math.pow(1 + monthly, 12) - 1).toBeCloseTo(annual, 10);
  });

  it('handles a negative annual rate without producing NaN', () => {
    const monthly = monthlyRate(-0.01);
    expect(Number.isFinite(monthly)).toBe(true);
    expect(monthly).toBeLessThan(0);
  });
});

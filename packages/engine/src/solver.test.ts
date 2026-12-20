import { describe, expect, it } from 'vitest';
import { findXMax, solveExtraContribution } from './solver.ts';

describe('findXMax', () => {
  it('is bounded by salary when the allowance is not binding', () => {
    const xMax = findXMax(10000, (x) => 0.03 * x, 60000);
    expect(xMax).toBeCloseTo(10000, 1);
  });

  it('is bounded by the annual allowance when salary is high', () => {
    // x + 0.03x <= 60000 => x <= 60000/1.03
    const xMax = findXMax(1_000_000, (x) => 0.03 * x, 60000);
    expect(xMax).toBeCloseTo(60000 / 1.03, 1);
  });
});

describe('solveExtraContribution', () => {
  it('reports on_track with zero extra when already meeting the required pot', () => {
    const result = solveExtraContribution({
      xCurrent: 1000,
      potAtContribution: (x) => 100000 + x,
      employerAnnualAt: () => 0,
      requiredPot: 90000,
      salary: 10000,
      annualAllowance: 60000,
    });
    expect(result.status).toBe('on_track');
    expect(result.extraOwnGrossAnnual).toBe(0);
    expect(result.extraTakeHomeMonthly).toBe(0);
    expect(result.extraIntoPotMonthly).toBe(0);
    expect(result.xStar).not.toBeNull();
  });

  it('reports short with a positive extra when reachable but not yet met', () => {
    const result = solveExtraContribution({
      xCurrent: 100,
      potAtContribution: (x) => 1000 + 2 * x,
      employerAnnualAt: (x) => 0.03 * x,
      requiredPot: 5000,
      salary: 10000,
      annualAllowance: 60000,
    });
    expect(result.status).toBe('short');
    expect(result.xStar).toBeCloseTo(2000, 0);
    expect(result.extraOwnGrossAnnual).toBeCloseTo(1900, 0);
    expect(result.extraOwnGrossAnnual).toBeGreaterThan(0);
    expect(result.extraTakeHomeMonthly).toBeCloseTo((0.8 * 1900) / 12, 1);
    expect(result.extraIntoPotMonthly).toBeCloseTo((2000 + 60 - 100 - 3) / 12, 1);
  });

  it('reports unreachable when even the maximum contribution falls short', () => {
    const result = solveExtraContribution({
      xCurrent: 100,
      potAtContribution: (x) => 1000 + 0.1 * x,
      employerAnnualAt: () => 0,
      requiredPot: 1_000_000,
      salary: 10000,
      annualAllowance: 60000,
    });
    expect(result.status).toBe('unreachable');
    expect(result.xStar).toBeNull();
    expect(result.extraOwnGrossAnnual).toBeNull();
    expect(result.extraTakeHomeMonthly).toBeNull();
    expect(result.extraIntoPotMonthly).toBeNull();
  });

  it('self-consistency: the solved x* meets the required pot and x* - 1 fails, for a short case', () => {
    const potAtContribution = (x: number) => 1000 + 2 * x;
    const requiredPot = 5000;
    const result = solveExtraContribution({
      xCurrent: 100,
      potAtContribution,
      employerAnnualAt: () => 0,
      requiredPot,
      salary: 10000,
      annualAllowance: 60000,
    });
    expect(result.xStar).not.toBeNull();
    const xStar = result.xStar as number;
    expect(potAtContribution(xStar)).toBeGreaterThanOrEqual(requiredPot - 0.01);
    expect(potAtContribution(xStar - 1)).toBeLessThan(requiredPot);
  });
});

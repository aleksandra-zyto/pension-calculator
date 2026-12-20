import { describe, expect, it } from 'vitest';
import {
  employerAnnual,
  earningsBase,
  matchPercent,
  monthlyContribution,
  ownGrossAnnual,
  ownTakeHomeAnnual,
} from './contributions.ts';

const LOWER = 6240;
const UPPER = 50270;

describe('earningsBase', () => {
  it('is zero at the qualifying earnings lower limit', () => {
    expect(earningsBase(6240, 'qualifying_earnings', LOWER, UPPER)).toBe(0);
  });

  it('clamps to zero below the lower limit, never negative', () => {
    expect(earningsBase(5000, 'qualifying_earnings', LOWER, UPPER)).toBe(0);
  });

  it('computes the qualifying band for a salary between the limits', () => {
    // Hand-checked case 1: £40,000 salary -> base £33,760.
    expect(earningsBase(40000, 'qualifying_earnings', LOWER, UPPER)).toBe(33760);
  });

  it('clamps at the qualifying earnings upper limit', () => {
    expect(earningsBase(50270, 'qualifying_earnings', LOWER, UPPER)).toBe(44030);
    expect(earningsBase(50271, 'qualifying_earnings', LOWER, UPPER)).toBe(44030);
  });

  it('uses the full salary when the full_salary basis is selected', () => {
    expect(earningsBase(100000, 'full_salary', LOWER, UPPER)).toBe(100000);
  });
});

describe('ownGrossAnnual', () => {
  it('matches the hand-checked case: 5% of a £33,760 base is £1,688', () => {
    expect(ownGrossAnnual(5, 33760)).toBeCloseTo(1688, 6);
  });

  it('is zero when the base is zero', () => {
    expect(ownGrossAnnual(10, 0)).toBe(0);
  });
});

describe('matchPercent', () => {
  it('is zero when matching is disabled', () => {
    expect(matchPercent(5, 1, 3, false)).toBe(0);
  });

  it('is capped at the cap percent', () => {
    expect(matchPercent(5, 1, 3, true)).toBe(3);
  });

  it('is own percent times ratio when under the cap', () => {
    expect(matchPercent(2, 1, 3, true)).toBe(2);
  });

  it('applies the match ratio', () => {
    expect(matchPercent(2, 0.5, 3, true)).toBe(1);
  });
});

describe('employerAnnual', () => {
  it('sums the fixed and matched percentages over the base', () => {
    expect(employerAnnual(3, 2, 33760)).toBeCloseTo(0.05 * 33760, 6);
  });
});

describe('ownTakeHomeAnnual', () => {
  it('matches the hand-checked case: £1,688 gross costs £1,350.40 take-home', () => {
    expect(ownTakeHomeAnnual(1688)).toBeCloseTo(1350.4, 6);
  });

  it('is £112.53 a month for the hand-checked case', () => {
    expect(ownTakeHomeAnnual(1688) / 12).toBeCloseTo(112.53, 2);
  });
});

describe('monthlyContribution', () => {
  it('sums gross own and employer annual contributions, divided by 12', () => {
    expect(monthlyContribution(1688, 0)).toBeCloseTo(1688 / 12, 6);
  });
});

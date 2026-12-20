import { describe, expect, it } from 'vitest';
import { accumulate, decumulate, requiredPot } from './simulate.ts';

describe('accumulate - hand-checked case (zero real return)', () => {
  it('£1,000 start, £100/month for 10 years (120 months) gives exactly £13,000', () => {
    expect(accumulate(1000, 100, 0, 120)).toBeCloseTo(13000, 6);
  });

  it('grows faster with a positive monthly rate than with a zero rate', () => {
    const zero = accumulate(1000, 100, 0, 120);
    const positive = accumulate(1000, 100, 0.003, 120);
    expect(positive).toBeGreaterThan(zero);
  });

  it('does not blow up with a slightly negative monthly rate', () => {
    const result = accumulate(1000, 100, -0.001, 120);
    expect(Number.isFinite(result)).toBe(true);
  });

  it('with zero months returns the starting pot unchanged', () => {
    expect(accumulate(5000, 100, 0.005, 0)).toBe(5000);
  });

  it('self-consistency: a higher monthly contribution never lowers the pot', () => {
    const lower = accumulate(10000, 200, 0.004, 240);
    const higher = accumulate(10000, 201, 0.004, 240);
    expect(higher).toBeGreaterThanOrEqual(lower);
  });
});

describe('requiredPot - hand-checked case (zero real return)', () => {
  it('£500/month for 20 years (240 months) requires exactly £120,000', () => {
    const withdrawals = Array(240).fill(500);
    expect(requiredPot(withdrawals, 0)).toBeCloseTo(120000, 6);
  });

  it('requires less than the simple sum when the monthly rate is positive', () => {
    const withdrawals = Array(240).fill(500);
    const atZero = requiredPot(withdrawals, 0);
    const atPositive = requiredPot(withdrawals, 0.003);
    expect(atPositive).toBeLessThan(atZero);
  });

  it('returns zero for an empty withdrawal schedule', () => {
    expect(requiredPot([], 0.003)).toBe(0);
  });
});

describe('decumulate', () => {
  it('reduces the pot by each withdrawal at a zero rate', () => {
    const { potAfterEachMonth, depletionMonthIndex } = decumulate(1000, [300, 300, 300], 0);
    expect(potAfterEachMonth).toEqual([700, 400, 100]);
    expect(depletionMonthIndex).toBeNull();
  });

  it('reports the first month the pot goes negative', () => {
    const { depletionMonthIndex } = decumulate(1000, [600, 600], 0);
    expect(depletionMonthIndex).toBe(1);
  });

  it('reports null when the pot lasts the full schedule', () => {
    const { depletionMonthIndex } = decumulate(120000, Array(240).fill(500), 0);
    expect(depletionMonthIndex).toBeNull();
  });
});

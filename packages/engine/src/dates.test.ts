import { describe, expect, it } from 'vitest';
import { ageInCompletedYears, ageInYearsFractional } from './dates.ts';

describe('ageInYearsFractional', () => {
  it('returns exactly N years on the exact anniversary', () => {
    expect(ageInYearsFractional('1990-01-01', '2026-01-01')).toBeCloseTo(36, 6);
  });

  it('returns N.5 years exactly halfway between anniversaries (same day-of-month)', () => {
    expect(ageInYearsFractional('1990-01-01', '2026-07-01')).toBeCloseTo(36.5, 6);
  });

  it('accounts for partial months since the last monthiversary', () => {
    // 1990-06-15 -> 2026-06-15 is exactly 36 years (432 months).
    // 2026-06-15 -> 2026-12-15 is 6 more months (438 months total).
    // 2026-12-15 -> 2026-12-20 is 5 of the 31 days until the next monthiversary (2027-01-15).
    const age = ageInYearsFractional('1990-06-15', '2026-12-20');
    expect(age).toBeCloseTo((438 + 5 / 31) / 12, 6);
  });

  it('handles a leap-day date of birth', () => {
    const age = ageInYearsFractional('2000-02-29', '2026-03-01');
    expect(age).toBeGreaterThan(26);
    expect(age).toBeLessThan(26.1);
  });
});

describe('ageInCompletedYears', () => {
  it('returns the completed age before the birthday this year', () => {
    expect(ageInCompletedYears('1990-12-25', '2026-12-20')).toBe(35);
  });

  it('returns the completed age on the birthday', () => {
    expect(ageInCompletedYears('1990-12-20', '2026-12-20')).toBe(36);
  });

  it('returns the completed age after the birthday this year', () => {
    expect(ageInCompletedYears('1990-01-01', '2026-12-20')).toBe(36);
  });
});

import type { TaxBand } from 'shared';
import { describe, expect, it } from 'vitest';
import { isContributionUnreasonable } from './contributionReasonableness.ts';

const PERSONAL_ALLOWANCE = 12570;
const MIS_GROSS = 31500;
// Minimum living net, derived via our own tax engine (not an officially
// published JRF figure): (31500 - 12570) * 0.2 = 3786 tax -> net 27714.
const flatBands: TaxBand[] = [{ upTo: null, rate: 0.2 }];

describe('isContributionUnreasonable', () => {
  it('is true when there is no required contribution at all (already unreachable)', () => {
    expect(
      isContributionUnreasonable({
        salary: 40000,
        requiredOwnGrossAnnual: null,
        personalAllowance: PERSONAL_ALLOWANCE,
        bands: flatBands,
        minimumIncomeStandardGrossAnnual: MIS_GROSS,
      }),
    ).toBe(true);
  });

  it('is false for a modest contribution that leaves a comfortable take-home', () => {
    expect(
      isContributionUnreasonable({
        salary: 40000,
        requiredOwnGrossAnnual: 5000,
        personalAllowance: PERSONAL_ALLOWANCE,
        bands: flatBands,
        minimumIncomeStandardGrossAnnual: MIS_GROSS,
      }),
    ).toBe(false);
  });

  it('is true when the required contribution leaves take-home below the minimum living income, even under 50% of salary', () => {
    expect(
      isContributionUnreasonable({
        salary: 35000,
        requiredOwnGrossAnnual: 12000, // 34% of salary
        personalAllowance: PERSONAL_ALLOWANCE,
        bands: flatBands,
        minimumIncomeStandardGrossAnnual: MIS_GROSS,
      }),
    ).toBe(true);
  });

  it('is false at exactly 50% of salary, when take-home still clears the minimum', () => {
    expect(
      isContributionUnreasonable({
        salary: 200000,
        requiredOwnGrossAnnual: 100000,
        personalAllowance: PERSONAL_ALLOWANCE,
        bands: flatBands,
        minimumIncomeStandardGrossAnnual: MIS_GROSS,
      }),
    ).toBe(false);
  });

  it('is true just above 50% of salary, even when take-home would otherwise be comfortable', () => {
    expect(
      isContributionUnreasonable({
        salary: 200000,
        requiredOwnGrossAnnual: 100001,
        personalAllowance: PERSONAL_ALLOWANCE,
        bands: flatBands,
        minimumIncomeStandardGrossAnnual: MIS_GROSS,
      }),
    ).toBe(true);
  });
});

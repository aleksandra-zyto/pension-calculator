import type { TaxBand } from 'shared';
import { describe, expect, it } from 'vitest';
import { estimateTakeHomeAnnual } from './takeHome.ts';

const restOfUkBands: TaxBand[] = [
  { upTo: 50270, rate: 0.2 },
  { upTo: 125140, rate: 0.4 },
  { upTo: null, rate: 0.45 },
];

describe('estimateTakeHomeAnnual', () => {
  it('is salary minus income tax minus the own take-home contribution cost', () => {
    const salary = 40000;
    const ownGrossAnnual = 1688; // 5% of the £33,760 qualifying earnings base
    const result = estimateTakeHomeAnnual(salary, ownGrossAnnual, 12570, restOfUkBands);
    const expectedTax = (salary - 12570) * 0.2;
    const expectedTakeHomeCost = 0.8 * ownGrossAnnual;
    expect(result).toBeCloseTo(salary - expectedTax - expectedTakeHomeCost, 6);
  });

  it('is less than gross salary', () => {
    expect(estimateTakeHomeAnnual(40000, 1688, 12570, restOfUkBands)).toBeLessThan(40000);
  });
});

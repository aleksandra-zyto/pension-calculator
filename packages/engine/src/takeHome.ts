import type { TaxBand } from 'shared';
import { ownTakeHomeAnnual } from './contributions.ts';
import { incomeTax } from './tax.ts';

export function estimateTakeHomeAnnual(
  salary: number,
  ownGrossAnnual: number,
  personalAllowance: number,
  bands: TaxBand[],
): number {
  return salary - incomeTax(salary, personalAllowance, bands) - ownTakeHomeAnnual(ownGrossAnnual);
}

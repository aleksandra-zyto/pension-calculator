import type { TaxBand } from 'shared';
import { estimateTakeHomeAnnual } from './takeHome.ts';
import { incomeTax } from './tax.ts';

const MAX_REASONABLE_CONTRIBUTION_FRACTION = 0.5;

/**
 * Whether the required own contribution (x*) would be an unreasonable
 * sacrifice to ask of someone: more than half their gross salary, or it
 * would leave take-home pay below a minimum standard of living. The
 * minimum living income is derived from the JRF Minimum Income Standard
 * (a published gross figure) via this same tax engine, since JRF does not
 * publish a net/take-home equivalent - see config/assumptions sources.
 */
export function isContributionUnreasonable(params: {
  salary: number;
  requiredOwnGrossAnnual: number | null;
  personalAllowance: number;
  bands: TaxBand[];
  minimumIncomeStandardGrossAnnual: number;
}): boolean {
  if (params.requiredOwnGrossAnnual === null) {
    return true;
  }

  if (params.requiredOwnGrossAnnual > params.salary * MAX_REASONABLE_CONTRIBUTION_FRACTION) {
    return true;
  }

  const takeHomeAfterRequired = estimateTakeHomeAnnual(
    params.salary,
    params.requiredOwnGrossAnnual,
    params.personalAllowance,
    params.bands,
  );
  const minimumLivingNetAnnual =
    params.minimumIncomeStandardGrossAnnual -
    incomeTax(params.minimumIncomeStandardGrossAnnual, params.personalAllowance, params.bands);

  return takeHomeAfterRequired < minimumLivingNetAnnual;
}

import type { TaxBand } from 'shared';

export function incomeTax(taxable: number, personalAllowance: number, bands: TaxBand[]): number {
  if (taxable <= personalAllowance) {
    return 0;
  }

  let tax = 0;
  let lowerBound = personalAllowance;

  for (const band of bands) {
    const upperBound = band.upTo ?? Infinity;
    const sliceAmount = Math.max(0, Math.min(taxable, upperBound) - lowerBound);
    tax += sliceAmount * band.rate;
    if (taxable <= upperBound) {
      break;
    }
    lowerBound = upperBound;
  }

  return tax;
}

/**
 * Solves for the gross annual withdrawal W such that
 * net = SP + W - incomeTax(SP + (1 - taxFreeFraction) * W) equals target.
 * net is increasing in W, so bisection converges; ~100 iterations, tol £0.005.
 */
export function grossWithdrawalForNet(
  target: number,
  statePension: number,
  personalAllowance: number,
  bands: TaxBand[],
  taxFreeFraction: number,
): number {
  const net = (w: number) =>
    statePension + w - incomeTax(statePension + (1 - taxFreeFraction) * w, personalAllowance, bands);

  if (net(0) >= target) {
    return 0;
  }

  let lo = 0;
  let hi = 10 * target + 100000;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (net(mid) < target) {
      lo = mid;
    } else {
      hi = mid;
    }
    if (hi - lo < 0.005) {
      break;
    }
  }
  return (lo + hi) / 2;
}

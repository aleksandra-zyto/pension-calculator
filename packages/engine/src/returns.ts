export function realAnnualReturn(nominalGrowth: number, inflation: number, annualFee: number): number {
  return (1 + nominalGrowth - annualFee) / (1 + inflation) - 1;
}

export function monthlyRate(annualRate: number): number {
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

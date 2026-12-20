/**
 * Pot value at the start (index 0) and after each of `months` contributions.
 */
export function accumulateSeries(
  startPot: number,
  monthlyContribution: number,
  monthlyRate: number,
  months: number,
): number[] {
  const series = [startPot];
  let pot = startPot;
  for (let t = 0; t < months; t++) {
    pot = pot * (1 + monthlyRate) + monthlyContribution;
    series.push(pot);
  }
  return series;
}

export function accumulate(
  startPot: number,
  monthlyContribution: number,
  monthlyRate: number,
  months: number,
): number {
  const series = accumulateSeries(startPot, monthlyContribution, monthlyRate, months);
  return series[series.length - 1];
}

/**
 * Backward recursion: the pot needed today so that, after drawing each
 * withdrawal in order (indexed 0..K-1), it reaches exactly zero by the end.
 */
export function requiredPot(withdrawals: number[], monthlyRate: number): number {
  let pot = 0;
  for (let k = withdrawals.length - 1; k >= 0; k--) {
    pot = (pot + withdrawals[k]) / (1 + monthlyRate);
  }
  return pot;
}

export function decumulate(
  startPot: number,
  withdrawals: number[],
  monthlyRate: number,
): { potAfterEachMonth: number[]; depletionMonthIndex: number | null } {
  const potAfterEachMonth: number[] = [];
  let pot = startPot;
  let depletionMonthIndex: number | null = null;

  for (let k = 0; k < withdrawals.length; k++) {
    pot = pot * (1 + monthlyRate) - withdrawals[k];
    potAfterEachMonth.push(pot);
    if (depletionMonthIndex === null && pot < 0) {
      depletionMonthIndex = k;
    }
  }

  return { potAfterEachMonth, depletionMonthIndex };
}

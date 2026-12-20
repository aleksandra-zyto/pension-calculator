import type { ScenarioStatus } from 'shared';

export function formatPounds(amount: number): string {
  return `£${Math.round(amount).toLocaleString('en-GB')}`;
}

export function formatPoundsExact(amount: number): string {
  return `£${amount.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatGapAtRetirement(gap: number): string {
  return gap > 0 ? `${formatPounds(gap)} short` : `${formatPounds(Math.abs(gap))} ahead`;
}

export function formatExtraToSave(
  status: ScenarioStatus,
  extraTakeHomeMonthly: number | null,
  extraIntoPotMonthly: number | null,
): string {
  if (status === 'on_track') {
    return 'Nothing needed';
  }
  if (status === 'unreachable') {
    return 'Not reachable by saving alone. Consider retiring later or lowering your target income.';
  }
  return `About ${formatPounds(extraTakeHomeMonthly ?? 0)} a month less in your pay (${formatPounds(extraIntoPotMonthly ?? 0)} reaches your pot)`;
}

export function formatPotLastsTo(depletionAge: number | null, planEndAge: number): string {
  if (depletionAge === null) {
    return `${planEndAge}+`;
  }
  return `${Math.floor(depletionAge)}`;
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1).replace(/\.0$/, '')}%`;
}

export function formatUkDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function statusLabel(status: ScenarioStatus): { icon: string; text: string } {
  switch (status) {
    case 'on_track':
      return { icon: '✓', text: 'On track' };
    case 'short':
      return { icon: '⚠', text: 'Short' };
    case 'unreachable':
      return { icon: '✕', text: 'Not reachable by saving alone' };
  }
}

export function formatScenarioDescriptor(
  nominalGrowth: number,
  statePensionAge: number,
  centralStatePensionAge: number,
): string {
  const growthText = `${formatPercent(nominalGrowth)} growth`;
  const diffMonths = Math.round((statePensionAge - centralStatePensionAge) * 12);
  if (diffMonths === 0) {
    return growthText;
  }
  const sign = diffMonths > 0 ? '+' : '';
  return `${growthText}, State Pension age ${sign}${diffMonths} months`;
}

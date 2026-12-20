import type { AssumptionsConfig, EarningsBasisInput, ProjectionResult } from 'shared';
import { formatPercent, formatPounds, formatPoundsExact, formatUkDate } from '../lib/format.ts';

const SCENARIO_NAMES: Record<'cautious' | 'central' | 'optimistic', string> = {
  cautious: 'Cautious',
  central: 'Central',
  optimistic: 'Optimistic',
};

const EARNINGS_BASIS_LABELS: Record<EarningsBasisInput, string> = {
  qualifying_earnings: 'Qualifying earnings (£6,240 to £50,270)',
  full_salary: 'Full salary',
};

export function AssumptionsPanel({
  assumptions,
  projection,
  planEndAge,
  earningsBasis,
}: {
  assumptions: AssumptionsConfig;
  projection: ProjectionResult | null;
  planEndAge: number;
  earningsBasis: EarningsBasisInput;
}) {
  const statePensionAnnual = assumptions.pension.statePensionWeekly * assumptions.pension.weeksPerYear;

  return (
    <details>
      <summary>What we assumed</summary>

      <p>These figures are illustrations, not financial advice.</p>
      <p>Nothing you enter here is saved on our servers - it stays on your device.</p>

      <ul>
        <li>
          Assumptions version {assumptions.version}, as of {formatUkDate(assumptions.asOf)}.
        </li>
        <li>
          Valid from: {formatUkDate(assumptions.validFrom)}
          {assumptions.validTo !== undefined ? ` to ${formatUkDate(assumptions.validTo)}` : ''}.
        </li>
        <li>Inflation (CPI): {formatPercent(assumptions.economics.inflation)} a year.</li>
        <li>Annual fee: {formatPercent(assumptions.economics.annualFee)}.</li>
        <li>Plan-end age used: {planEndAge}.</li>
        <li>Earnings basis: {EARNINGS_BASIS_LABELS[earningsBasis]}.</li>
        <li>
          Full new State Pension: {formatPounds(statePensionAnnual)} a year (
          {formatPoundsExact(assumptions.pension.statePensionWeekly)} a week), from your State Pension age.
        </li>
      </ul>

      <p>Growth assumptions used for each scenario:</p>
      <ul>
        {(projection?.scenarios ?? assumptions.economics.scenarios).map((scenario) => (
          <li key={scenario.id}>
            {SCENARIO_NAMES[scenario.id]}: {formatPercent(scenario.nominalGrowth)} a year
            {'statePensionAge' in scenario ? `, State Pension age ${Math.round(scenario.statePensionAge)}` : ''}
          </li>
        ))}
      </ul>
    </details>
  );
}

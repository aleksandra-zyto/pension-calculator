import type { IncomeBreakdownPhase, ScenarioResult } from 'shared';
import { formatPounds } from '../lib/format.ts';

function PhaseTable({ title, phase }: { title: string; phase: IncomeBreakdownPhase }) {
  return (
    <div>
      <h3>{title}</h3>
      <dl>
        <dt>Target net income</dt>
        <dd>{formatPounds(phase.targetNetAnnual)} a year</dd>
        <dt>State Pension (gross)</dt>
        <dd>{formatPounds(phase.statePensionAnnual)} a year</dd>
        <dt>Pension withdrawal (gross)</dt>
        <dd>{formatPounds(phase.withdrawalAnnual)} a year</dd>
        <dt>Income tax</dt>
        <dd>{formatPounds(phase.incomeTaxAnnual)} a year</dd>
      </dl>
    </div>
  );
}

export function IncomeBreakdown({
  incomeBreakdown,
  retirementAge,
  statePensionAge,
  planEndAge,
}: {
  incomeBreakdown: ScenarioResult['incomeBreakdown'];
  retirementAge: number;
  statePensionAge: number;
  planEndAge: number;
}) {
  const roundedStatePensionAge = Math.round(statePensionAge);

  return (
    <section>
      <h2>Income in retirement, by phase</h2>
      <p>Annual figures, in today's money.</p>
      {incomeBreakdown.phase1 && (
        <PhaseTable
          title={`From age ${retirementAge} to ${roundedStatePensionAge} (before your State Pension starts)`}
          phase={incomeBreakdown.phase1}
        />
      )}
      <PhaseTable
        title={`From age ${incomeBreakdown.phase1 ? roundedStatePensionAge : retirementAge} to ${planEndAge} (State Pension age onward)`}
        phase={incomeBreakdown.phase2}
      />
    </section>
  );
}

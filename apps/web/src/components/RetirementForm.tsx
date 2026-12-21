import {
  computeLevers,
  earningsBase,
  employerMatchNudge,
  isContributionUnreasonable,
  maxFeasibleOwnContributionPercent,
  ownGrossAnnual,
  ownTakeHomeAnnual,
  project,
} from 'engine';
import { useMemo, useState } from 'react';
import type { AssumptionsConfig, ProjectionResult, ScenarioResult } from 'shared';
import { defaultRawFormState } from '../lib/defaultRawFormState.ts';
import { loadFormState, saveFormState } from '../lib/formPersistence.ts';
import type { FieldKey, RawFormState } from '../lib/formTypes.ts';
import { parseFormState } from '../lib/parseFormState.ts';
import { validateForm } from '../lib/validateForm.ts';
import { AssumptionsPanel } from './AssumptionsPanel.tsx';
import { Chart } from './Chart.tsx';
import { ContributionSlider } from './ContributionSlider.tsx';
import { DobField } from './DobField.tsx';
import { EmployerMatchNudge } from './EmployerMatchNudge.tsx';
import { IncomeBreakdown } from './IncomeBreakdown.tsx';
import { Levers } from './Levers.tsx';
import { NumberField } from './NumberField.tsx';
import { RadioGroup } from './RadioGroup.tsx';
import { ScenarioList } from './ScenarioList.tsx';

const REGION_OPTIONS = [
  { value: 'rest_of_uk', label: 'England, Wales or Northern Ireland' },
  { value: 'scotland', label: 'Scotland' },
];

const YES_NO_OPTIONS = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

export function RetirementForm({ assumptions, today }: { assumptions: AssumptionsConfig; today: string }) {
  const [raw, setRaw] = useState<RawFormState>(() => loadFormState() ?? defaultRawFormState(assumptions));
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [selectedScenarioId, setSelectedScenarioId] = useState<ScenarioResult['id']>('central');

  const { errors, warnings } = useMemo(
    () => validateForm(raw, assumptions, today),
    [raw, assumptions, today],
  );

  const projection: ProjectionResult | null = useMemo(() => {
    if (Object.keys(errors).length > 0) {
      return null;
    }
    return project(parseFormState(raw), assumptions, today);
  }, [raw, errors, assumptions, today]);

  const planEndAge = Number(raw.planEndAge) || assumptions.economics.defaultPlanEndAge;

  const sliderInfo = useMemo(() => {
    if (!projection) {
      return null;
    }
    const input = parseFormState(raw);
    const B = earningsBase(
      input.salary,
      input.earningsBasis ?? 'qualifying_earnings',
      assumptions.pension.autoEnrolment.lowerLimit,
      assumptions.pension.autoEnrolment.upperLimit,
    );
    const ownPercent = input.ownContributionPercent;
    const grossAnnual = ownGrossAnnual(ownPercent, B);
    const feasibleMax = maxFeasibleOwnContributionPercent(input, assumptions);
    return {
      // Range 0 to the larger of 30% and the entered value, capped by feasibility.
      max: Math.min(Math.max(30, ownPercent), feasibleMax),
      grossMonthly: grossAnnual / 12,
      takeHomeMonthly: ownTakeHomeAnnual(grossAnnual) / 12,
    };
  }, [projection, raw, assumptions]);

  const matchNudge = useMemo(() => {
    if (!projection) {
      return null;
    }
    return employerMatchNudge(parseFormState(raw), assumptions);
  }, [projection, raw, assumptions]);

  const leversInfo = useMemo(() => {
    if (!projection) {
      return null;
    }
    const input = parseFormState(raw);
    const selectedScenario = projection.scenarios.find((s) => s.id === selectedScenarioId)!;
    const unreasonable = isContributionUnreasonable({
      salary: input.salary,
      requiredOwnGrossAnnual: selectedScenario.requiredOwnGrossAnnual,
      personalAllowance: assumptions.tax.personalAllowance,
      bands: assumptions.tax.regions[input.region],
      minimumIncomeStandardGrossAnnual: assumptions.economics.minimumIncomeStandardGrossAnnual,
    });
    if (!unreasonable) {
      return null;
    }
    return computeLevers(input, assumptions, today, selectedScenarioId);
  }, [projection, raw, assumptions, selectedScenarioId, today]);

  function set<K extends keyof RawFormState>(field: K, value: RawFormState[K]) {
    setRaw((prev) => ({ ...prev, [field]: value }));
  }

  // Persisting on blur (rather than on every keystroke) keeps writes to
  // sessionStorage tied to the same moment validation runs, instead of
  // firing continuously while the user is still typing.
  function handleBlur(field?: FieldKey) {
    if (field) {
      setTouched((prev) => ({ ...prev, [field]: true }));
    }
    saveFormState(raw);
  }

  function shown(field: FieldKey, messages: Partial<Record<FieldKey, string>>): string | undefined {
    return touched[field] ? messages[field] : undefined;
  }

  return (
    <>
      <AssumptionsPanel
        assumptions={assumptions}
        projection={projection}
        planEndAge={planEndAge}
        earningsBasis={raw.earningsBasis}
      />
      <form noValidate>
      <div className="form-section">
        <h3 className="form-section-title">About you</h3>
        <div className="form-grid">
          <div className="span-2">
            <DobField
              day={raw.dobDay}
              month={raw.dobMonth}
              year={raw.dobYear}
              error={shown('dob', errors)}
              onChangeDay={(v) => set('dobDay', v)}
              onChangeMonth={(v) => set('dobMonth', v)}
              onChangeYear={(v) => set('dobYear', v)}
              onBlur={() => handleBlur('dob')}
            />
          </div>

          <RadioGroup
            legend="Where you live"
            name="region"
            error={shown('region', errors)}
            options={REGION_OPTIONS}
            value={raw.region}
            onValueChange={(v) => set('region', v as RawFormState['region'])}
            onBlur={() => handleBlur('region')}
          />

          <NumberField
            id="salary"
            label="Yearly salary before tax"
            value={raw.salary}
            error={shown('salary', errors)}
            warning={shown('salary', warnings)}
            onValueChange={(v) => set('salary', v)}
            onBlur={() => handleBlur('salary')}
            min={0}
          />
        </div>
      </div>

      <div className="form-section">
        <h3 className="form-section-title">Your pension</h3>
        <NumberField
          id="currentPot"
          label="Current pension pot"
          hint="Use £0 if you have none."
          value={raw.currentPot}
          error={shown('currentPot', errors)}
          warning={shown('currentPot', warnings)}
          onValueChange={(v) => set('currentPot', v)}
          onBlur={() => handleBlur('currentPot')}
          min={0}
        />

        <NumberField
          id="ownContributionPercent"
          label="How much of your salary do you contribute to your pension?"
          hint="As a percentage of your qualifying earnings (between £6,240 and £50,270). Check your payslip or pension statement for the exact figure."
          value={raw.ownContributionPercent}
          error={shown('ownContributionPercent', errors)}
          warning={shown('ownContributionPercent', warnings)}
          onValueChange={(v) => set('ownContributionPercent', v)}
          onBlur={() => handleBlur('ownContributionPercent')}
          min={0}
          max={100}
        />

        <NumberField
          id="employerFixedPercent"
          label="Employer contribution (fixed %)"
          hint="Most employers pay at least 3%."
          value={raw.employerFixedPercent}
          error={shown('employerFixedPercent', errors)}
          onValueChange={(v) => set('employerFixedPercent', v)}
          onBlur={() => handleBlur('employerFixedPercent')}
          min={0}
          max={100}
        />

        <RadioGroup
          legend="Does your employer match your contributions?"
          name="employerMatchEnabled"
          options={YES_NO_OPTIONS}
          value={raw.employerMatchEnabled ? 'yes' : 'no'}
          onValueChange={(v) => set('employerMatchEnabled', v === 'yes')}
          onBlur={() => handleBlur()}
        />

        {raw.employerMatchEnabled && (
          <NumberField
            id="employerMatchCapPercent"
            label="Employer match cap"
            value={raw.employerMatchCapPercent}
            error={shown('employerMatchCapPercent', errors)}
            onValueChange={(v) => set('employerMatchCapPercent', v)}
            onBlur={() => handleBlur('employerMatchCapPercent')}
            min={0}
            max={100}
          />
        )}

        {raw.employerMatchEnabled && <EmployerMatchNudge nudge={matchNudge} />}
      </div>

      <div className="form-section">
        <h3 className="form-section-title">Your retirement plans</h3>
        <div className="form-grid">
          <NumberField
            id="retirementAge"
            label="Age you'd like to retire"
            value={raw.retirementAge}
            error={shown('retirementAge', errors)}
            onValueChange={(v) => set('retirementAge', v)}
            onBlur={() => handleBlur('retirementAge')}
            min={57}
            max={75}
          />

          <div className="field">
            <NumberField
              id="targetIncomeAmount"
              label="Income you'd like in retirement (after tax, today's money)"
              value={raw.targetIncomeAmount}
              error={shown('targetIncomeAnnual', errors)}
              warning={shown('targetIncomeAnnual', warnings)}
              onValueChange={(v) => set('targetIncomeAmount', v)}
              onBlur={() => handleBlur('targetIncomeAnnual')}
              min={0}
            />
            <RadioGroup
              legend="Per"
              name="targetIncomePeriod"
              options={[
                { value: 'year', label: 'Per year' },
                { value: 'month', label: 'Per month' },
              ]}
              value={raw.targetIncomePeriod}
              onValueChange={(v) => set('targetIncomePeriod', v as RawFormState['targetIncomePeriod'])}
              onBlur={() => handleBlur()}
            />
          </div>
        </div>
      </div>

      <details open={advancedOpen} onToggle={(e) => setAdvancedOpen(e.currentTarget.open)}>
        <summary>Advanced settings</summary>

        <NumberField
          id="planEndAge"
          label="Plan-end age"
          value={raw.planEndAge}
          error={shown('planEndAge', errors)}
          onValueChange={(v) => set('planEndAge', v)}
          onBlur={() => handleBlur('planEndAge')}
          min={1}
        />

        <RadioGroup
          legend="Earnings basis"
          name="earningsBasis"
          options={[
            { value: 'qualifying_earnings', label: 'Qualifying earnings' },
            { value: 'full_salary', label: 'Full salary' },
          ]}
          value={raw.earningsBasis}
          onValueChange={(v) => set('earningsBasis', v as RawFormState['earningsBasis'])}
          onBlur={() => handleBlur()}
        />

        {raw.employerMatchEnabled && (
          <NumberField
            id="employerMatchRatio"
            label="Employer match ratio"
            value={raw.employerMatchRatio}
            onValueChange={(v) => set('employerMatchRatio', v)}
            onBlur={() => handleBlur()}
            min={0}
            step="any"
          />
        )}

        <NumberField
          id="inflation"
          label="Inflation (CPI)"
          value={raw.inflation}
          onValueChange={(v) => set('inflation', v)}
          onBlur={() => handleBlur()}
          step="any"
        />

        <NumberField
          id="annualFee"
          label="Annual fee"
          value={raw.annualFee}
          onValueChange={(v) => set('annualFee', v)}
          onBlur={() => handleBlur()}
          step="any"
        />

        <NumberField
          id="growthCautious"
          label="Cautious scenario growth"
          value={raw.growthCautious}
          warning={shown('growthCautious', warnings)}
          onValueChange={(v) => set('growthCautious', v)}
          onBlur={() => handleBlur('growthCautious')}
          step="any"
        />

        <NumberField
          id="growthCentral"
          label="Central scenario growth"
          value={raw.growthCentral}
          warning={shown('growthCentral', warnings)}
          onValueChange={(v) => set('growthCentral', v)}
          onBlur={() => handleBlur('growthCentral')}
          step="any"
        />

        <NumberField
          id="growthOptimistic"
          label="Optimistic scenario growth"
          value={raw.growthOptimistic}
          warning={shown('growthOptimistic', warnings)}
          onValueChange={(v) => set('growthOptimistic', v)}
          onBlur={() => handleBlur('growthOptimistic')}
          step="any"
        />
      </details>

      {projection && sliderInfo ? (
        <>
          <ScenarioList
            projection={projection}
            planEndAge={planEndAge}
            selectedScenarioId={selectedScenarioId}
            onSelectScenario={setSelectedScenarioId}
          />
          <Levers levers={leversInfo} />
          <ContributionSlider
            percent={Number(raw.ownContributionPercent) || 0}
            onChange={(v) => set('ownContributionPercent', String(v))}
            onCommit={() => handleBlur('ownContributionPercent')}
            max={sliderInfo.max}
            grossMonthly={sliderInfo.grossMonthly}
            takeHomeMonthly={sliderInfo.takeHomeMonthly}
          />
          {(() => {
            const selectedScenario = projection.scenarios.find((s) => s.id === selectedScenarioId)!;
            return (
              <>
                <Chart
                  series={selectedScenario.series}
                  retirementAge={Number(raw.retirementAge)}
                  statePensionAge={selectedScenario.statePensionAge}
                  depletionAge={selectedScenario.depletionAge}
                  planEndAge={planEndAge}
                  gapAtRetirement={selectedScenario.gapAtRetirement}
                  status={selectedScenario.status}
                />
                <IncomeBreakdown
                  incomeBreakdown={selectedScenario.incomeBreakdown}
                  retirementAge={Number(raw.retirementAge)}
                  statePensionAge={selectedScenario.statePensionAge}
                  planEndAge={planEndAge}
                />
              </>
            );
          })()}
        </>
      ) : (
        <p>Fix the highlighted fields to see your results.</p>
      )}
      </form>
    </>
  );
}

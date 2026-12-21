import type { ProjectionResult, ScenarioResult, ScenarioStatus } from 'shared';
import {
  formatExtraToSave,
  formatGapAtRetirement,
  formatPotLastsTo,
  formatScenarioDescriptor,
  statusLabel,
} from '../lib/format.ts';

const SCENARIO_NAMES: Record<ScenarioResult['id'], string> = {
  cautious: 'Cautious',
  central: 'Central',
  optimistic: 'Optimistic',
};

const STATUS_PILL_CLASS: Record<ScenarioStatus, string> = {
  on_track: 'status-pill status-pill--success',
  short: 'status-pill status-pill--warning',
  unreachable: 'status-pill status-pill--danger',
};

export function ScenarioList({
  projection,
  planEndAge,
  selectedScenarioId,
  onSelectScenario,
}: {
  projection: ProjectionResult;
  planEndAge: number;
  selectedScenarioId: ScenarioResult['id'];
  onSelectScenario: (id: ScenarioResult['id']) => void;
}) {
  const central = projection.scenarios.find((s) => s.id === 'central') ?? projection.scenarios[0];
  const onTrackCount = projection.scenarios.filter((s) => s.status === 'on_track').length;

  return (
    <section aria-live="polite">
      <h2>Your results</h2>
      <p>
        On track in {onTrackCount} of {projection.scenarios.length} scenarios.
      </p>
      <div className="table-scroll">
        <table className="scenario-table">
          <caption>Retirement scenarios: select a row to see it on the chart</caption>
          <thead>
            <tr>
              <th scope="col">Scenario</th>
              <th scope="col">Status</th>
              <th scope="col">At retirement</th>
              <th scope="col">Extra to save</th>
              <th scope="col">Pot lasts to</th>
            </tr>
          </thead>
          <tbody>
            {projection.scenarios.map((scenario) => {
              const status = statusLabel(scenario.status);
              const isSelected = scenario.id === selectedScenarioId;
              return (
                <tr
                  key={scenario.id}
                  aria-selected={isSelected}
                  onClick={() => onSelectScenario(scenario.id)}
                >
                  <th scope="row">
                    <label>
                      <input
                        className="sr-only"
                        type="radio"
                        name="selected-scenario"
                        value={scenario.id}
                        checked={isSelected}
                        onChange={() => onSelectScenario(scenario.id)}
                      />
                      {SCENARIO_NAMES[scenario.id]}
                      <br />
                      <span className="hint">
                        {formatScenarioDescriptor(
                          scenario.nominalGrowth,
                          scenario.statePensionAge,
                          central.statePensionAge,
                        )}
                      </span>
                    </label>
                  </th>
                  <td>
                    <span className={STATUS_PILL_CLASS[scenario.status]}>
                      <span aria-hidden="true">{status.icon}</span> {status.text}
                    </span>
                  </td>
                  <td>{formatGapAtRetirement(scenario.gapAtRetirement)}</td>
                  <td>
                    {formatExtraToSave(scenario.status, scenario.extraTakeHomeMonthly, scenario.extraIntoPotMonthly)}
                  </td>
                  <td>{formatPotLastsTo(scenario.depletionAge, planEndAge)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

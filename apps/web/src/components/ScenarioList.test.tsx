import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ProjectionResult, ScenarioResult } from 'shared';
import { describe, expect, it, vi } from 'vitest';
import { ScenarioList } from './ScenarioList.tsx';

function fixtureScenario(overrides: Partial<ScenarioResult>): ScenarioResult {
  return {
    id: 'central',
    nominalGrowth: 0.05,
    realReturn: 0.03,
    statePensionAge: 67,
    requiredPot: 400000,
    projectedPotAtRetirement: 350000,
    gapAtRetirement: 50000,
    status: 'short',
    extraTakeHomeMonthly: 85,
    extraIntoPotMonthly: 106,
    requiredOwnGrossAnnual: 2000,
    depletionAge: null,
    incomeBreakdown: {
      phase2: { targetNetAnnual: 25000, statePensionAnnual: 12547.6, withdrawalAnnual: 15000, incomeTaxAnnual: 1000 },
    },
    series: { ages: [45, 46], projected: [10000, 11000], required: [10000, 11000] },
    ...overrides,
  };
}

function fixtureProjection(): ProjectionResult {
  return {
    currentAge: 45,
    takeHomeEstimateAnnual: 32000,
    scenarios: [
      fixtureScenario({
        id: 'cautious',
        status: 'unreachable',
        requiredOwnGrossAnnual: null,
        extraTakeHomeMonthly: null,
        extraIntoPotMonthly: null,
        gapAtRetirement: 900000,
        depletionAge: 80,
      }),
      fixtureScenario({ id: 'central', status: 'short', gapAtRetirement: 50000, depletionAge: null }),
      fixtureScenario({
        id: 'optimistic',
        status: 'on_track',
        gapAtRetirement: -20000,
        requiredOwnGrossAnnual: 1500,
        extraTakeHomeMonthly: 0,
        extraIntoPotMonthly: 0,
        depletionAge: null,
      }),
    ],
  };
}

describe('ScenarioList', () => {
  it('renders one row per scenario, in cautious, central, optimistic order', () => {
    render(
      <ScenarioList
        projection={fixtureProjection()}
        planEndAge={95}
        selectedScenarioId="central"
        onSelectScenario={() => {}}
      />,
    );
    const rowHeaders = screen.getAllByRole('rowheader').map((el) => el.textContent);
    expect(rowHeaders[0]).toContain('Cautious');
    expect(rowHeaders[1]).toContain('Central');
    expect(rowHeaders[2]).toContain('Optimistic');
  });

  it('renders the on_track status with visible text, not colour alone', () => {
    render(
      <ScenarioList projection={fixtureProjection()} planEndAge={95} selectedScenarioId="central" onSelectScenario={() => {}} />,
    );
    expect(screen.getByText('On track')).toBeInTheDocument();
  });

  it('renders the short status with an extra-to-save figure', () => {
    render(
      <ScenarioList projection={fixtureProjection()} planEndAge={95} selectedScenarioId="central" onSelectScenario={() => {}} />,
    );
    expect(screen.getByText('Short')).toBeInTheDocument();
    expect(screen.getByText('About £85 a month less in your pay (£106 reaches your pot)')).toBeInTheDocument();
  });

  it('renders the unreachable status without showing an impossible figure', () => {
    render(
      <ScenarioList projection={fixtureProjection()} planEndAge={95} selectedScenarioId="central" onSelectScenario={() => {}} />,
    );
    expect(screen.getByText('Not reachable by saving alone')).toBeInTheDocument();
    expect(
      screen.getByText('Not reachable by saving alone. Consider retiring later or lowering your target income.'),
    ).toBeInTheDocument();
  });

  it('says nothing needed for the on_track scenario', () => {
    render(
      <ScenarioList projection={fixtureProjection()} planEndAge={95} selectedScenarioId="central" onSelectScenario={() => {}} />,
    );
    expect(screen.getByText('Nothing needed')).toBeInTheDocument();
  });

  it('shows the summary count of on-track scenarios', () => {
    render(
      <ScenarioList projection={fixtureProjection()} planEndAge={95} selectedScenarioId="central" onSelectScenario={() => {}} />,
    );
    expect(screen.getByText('On track in 1 of 3 scenarios.')).toBeInTheDocument();
  });

  it('selects a row via its radio input and calls onSelectScenario', async () => {
    const user = userEvent.setup();
    const onSelectScenario = vi.fn();
    render(
      <ScenarioList
        projection={fixtureProjection()}
        planEndAge={95}
        selectedScenarioId="central"
        onSelectScenario={onSelectScenario}
      />,
    );
    await user.click(screen.getByRole('radio', { name: /Optimistic/ }));
    expect(onSelectScenario).toHaveBeenCalledWith('optimistic');
  });

  it('selects a row by clicking anywhere in it, not just the radio', async () => {
    const user = userEvent.setup();
    const onSelectScenario = vi.fn();
    render(
      <ScenarioList
        projection={fixtureProjection()}
        planEndAge={95}
        selectedScenarioId="central"
        onSelectScenario={onSelectScenario}
      />,
    );
    await user.click(screen.getByText('Nothing needed'));
    expect(onSelectScenario).toHaveBeenCalledWith('optimistic');
  });

  it('shows "95+" for scenarios whose pot never depletes', () => {
    render(
      <ScenarioList projection={fixtureProjection()} planEndAge={95} selectedScenarioId="central" onSelectScenario={() => {}} />,
    );
    // central and optimistic both last to the plan-end age in this fixture.
    expect(screen.getAllByText('95+')).toHaveLength(2);
  });

  it('shows the depletion age for a scenario whose pot runs out', () => {
    render(
      <ScenarioList projection={fixtureProjection()} planEndAge={95} selectedScenarioId="central" onSelectScenario={() => {}} />,
    );
    expect(screen.getByText('80')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import type { ScenarioSeries } from 'shared';
import { describe, expect, it } from 'vitest';
import { Chart } from './Chart.tsx';

const series: ScenarioSeries = {
  ages: [45, 50, 55, 60, 67, 75, 85, 95],
  projected: [10000, 30000, 60000, 100000, 150000, 120000, 70000, 10000],
  required: [10000, 40000, 80000, 130000, 200000, 160000, 90000, 0],
};

describe('Chart', () => {
  it('renders without crashing for a reachable scenario', () => {
    const { container } = render(
      <Chart
        series={series}
        retirementAge={67}
        statePensionAge={67}
        depletionAge={null}
        planEndAge={95}
        gapAtRetirement={-50000}
        status="on_track"
      />,
    );
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(screen.getByText('Projected (your current contribution)')).toBeInTheDocument();
    expect(screen.getByText('Required (to meet your target)')).toBeInTheDocument();
    expect(screen.getByText('State Pension age: 67')).toBeInTheDocument();
    expect(screen.getByText('Plan ends at age 95')).toBeInTheDocument();
  });

  it('shows only the projected line and a message when unreachable', () => {
    render(
      <Chart
        series={{ ...series, required: null }}
        retirementAge={67}
        statePensionAge={67}
        depletionAge={72}
        planEndAge={95}
        gapAtRetirement={900000}
        status="unreachable"
      />,
    );
    expect(screen.getByText(/isn't reachable by saving alone/)).toBeInTheDocument();
    expect(screen.getByText('Projected (your current contribution)')).toBeInTheDocument();
    expect(screen.queryByText('Required (to meet your target)')).not.toBeInTheDocument();
  });
});

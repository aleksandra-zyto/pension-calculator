import { render, screen } from '@testing-library/react';
import type { AssumptionsConfig } from 'shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App.tsx';
import * as useAssumptionsModule from './hooks/useAssumptions.ts';

function fixtureAssumptions(overrides: Partial<AssumptionsConfig> = {}): AssumptionsConfig {
  return {
    version: 'test-1',
    validFrom: '2026-04-06',
    validTo: '2027-04-05',
    asOf: '2026-12-20',
    economics: {
      inflation: 0.02,
      annualFee: 0.005,
      defaultPlanEndAge: 95,
      minimumIncomeStandardGrossAnnual: 31500,
      scenarios: [
        { id: 'cautious', nominalGrowth: 0.02, statePensionAgeShiftMonths: 12 },
        { id: 'central', nominalGrowth: 0.05, statePensionAgeShiftMonths: 0 },
        { id: 'optimistic', nominalGrowth: 0.08, statePensionAgeShiftMonths: 0 },
      ],
    },
    pension: {
      statePensionWeekly: 241.3,
      weeksPerYear: 52,
      minimumRetirementAge: 57,
      maximumRetirementAge: 75,
      taxFreeFraction: 0.25,
      annualAllowance: 60000,
      lumpSumAllowanceWarnPot: 1073100,
      reliefRate: 0.2,
      autoEnrolment: { lowerLimit: 6240, upperLimit: 50270, trigger: 10000 },
    },
    tax: {
      personalAllowance: 12570,
      regions: {
        rest_of_uk: [{ upTo: null, rate: 0.2 }],
        scotland: [{ upTo: null, rate: 0.19 }],
      },
    },
    statePensionAgeTable: [{ dobFrom: null, dobTo: null, years: 67, months: 0 }],
    sources: [],
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('App - edge states', () => {
  it('shows a neutral loading message while assumptions load', () => {
    vi.spyOn(useAssumptionsModule, 'useAssumptions').mockReturnValue({ status: 'loading', retry: () => {} });
    render(<App />);
    expect(screen.getByText('Loading…')).toBeInTheDocument();
  });

  it('shows a blocking error with retry when assumptions fail to load, and no form', () => {
    const retry = vi.fn();
    vi.spyOn(useAssumptionsModule, 'useAssumptions').mockReturnValue({
      status: 'error',
      message: 'network down',
      retry,
    });
    render(<App />);
    expect(screen.getByRole('alert')).toHaveTextContent('network down');
    expect(screen.queryByText('Date of birth')).not.toBeInTheDocument();
  });

  it('does not show a stale notice when today is within the valid tax year', () => {
    vi.spyOn(useAssumptionsModule, 'useAssumptions').mockReturnValue({
      status: 'ready',
      data: fixtureAssumptions(),
      retry: () => {},
    });
    render(<App />);
    expect(screen.queryByText(/may be out of date/)).not.toBeInTheDocument();
  });

  it('shows a visible stale notice when the config has expired, without blocking the form', () => {
    vi.spyOn(useAssumptionsModule, 'useAssumptions').mockReturnValue({
      status: 'ready',
      data: fixtureAssumptions({ validFrom: '2024-04-06', validTo: '2025-04-05' }),
      retry: () => {},
    });
    render(<App />);
    expect(screen.getByText(/may be out of date/)).toBeInTheDocument();
    expect(screen.getByText('Date of birth')).toBeInTheDocument();
  });
});

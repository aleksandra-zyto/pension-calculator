import { render, screen } from '@testing-library/react';
import type { AssumptionsConfig, ProjectionResult } from 'shared';
import { describe, expect, it } from 'vitest';
import { AssumptionsPanel } from './AssumptionsPanel.tsx';

function fixtureAssumptions(): AssumptionsConfig {
  return {
    version: '2026-27.1',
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
  };
}

describe('AssumptionsPanel', () => {
  it('is collapsed by default but always present on the page', () => {
    render(
      <AssumptionsPanel
        assumptions={fixtureAssumptions()}
        projection={null}
        planEndAge={95}
        earningsBasis="qualifying_earnings"
      />,
    );
    const details = screen.getByText('What we assumed').closest('details');
    expect(details).not.toHaveAttribute('open');
    expect(screen.getByText('These figures are illustrations, not financial advice.')).toBeInTheDocument();
  });

  it('includes the legal and privacy lines', () => {
    render(
      <AssumptionsPanel
        assumptions={fixtureAssumptions()}
        projection={null}
        planEndAge={95}
        earningsBasis="qualifying_earnings"
      />,
    );
    expect(screen.getByText('These figures are illustrations, not financial advice.')).toBeInTheDocument();
    expect(screen.getByText(/stays on your device/)).toBeInTheDocument();
  });

  it('shows the version, as-of date, and tax year', () => {
    render(
      <AssumptionsPanel
        assumptions={fixtureAssumptions()}
        projection={null}
        planEndAge={95}
        earningsBasis="qualifying_earnings"
      />,
    );
    expect(screen.getByText(/2026-27\.1/)).toBeInTheDocument();
    expect(screen.getByText(/20 December 2026/)).toBeInTheDocument();
    expect(screen.getByText(/6 April 2026 to 5 April 2027/)).toBeInTheDocument();
  });

  it('shows just the start date when validTo is not set, for values with no fixed expiry', () => {
    const assumptions = fixtureAssumptions();
    assumptions.validTo = undefined;
    render(
      <AssumptionsPanel
        assumptions={assumptions}
        projection={null}
        planEndAge={95}
        earningsBasis="qualifying_earnings"
      />,
    );
    expect(screen.getByText(/Valid from: 6 April 2026\./)).toBeInTheDocument();
  });

  it('falls back to config default growth rates when no projection exists yet', () => {
    render(
      <AssumptionsPanel
        assumptions={fixtureAssumptions()}
        projection={null}
        planEndAge={95}
        earningsBasis="qualifying_earnings"
      />,
    );
    expect(screen.getByText(/Cautious: 2% a year/)).toBeInTheDocument();
    expect(screen.getByText(/Optimistic: 8% a year/)).toBeInTheDocument();
  });

  it('shows the live State Pension age per scenario once a projection exists', () => {
    const projection: ProjectionResult = {
      currentAge: 45,
      takeHomeEstimateAnnual: 32000,
      scenarios: [
        {
          id: 'cautious',
          nominalGrowth: 0.02,
          realReturn: 0.01,
          statePensionAge: 68,
          requiredPot: 100,
          projectedPotAtRetirement: 100,
          gapAtRetirement: 0,
          status: 'on_track',
          extraTakeHomeMonthly: 0,
          extraIntoPotMonthly: 0,
          requiredOwnGrossAnnual: 0,
          depletionAge: null,
          incomeBreakdown: { phase2: { targetNetAnnual: 1, statePensionAnnual: 1, withdrawalAnnual: 1, incomeTaxAnnual: 0 } },
          series: { ages: [45], projected: [100], required: [100] },
        },
      ],
    };
    render(
      <AssumptionsPanel
        assumptions={fixtureAssumptions()}
        projection={projection}
        planEndAge={95}
        earningsBasis="qualifying_earnings"
      />,
    );
    expect(screen.getByText(/Cautious: 2% a year, State Pension age 68/)).toBeInTheDocument();
  });
});

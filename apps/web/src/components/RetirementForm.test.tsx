import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AssumptionsConfig } from 'shared';
import { describe, expect, it } from 'vitest';
import { saveFormState, STORAGE_KEY } from '../lib/formPersistence.ts';
import type { RawFormState } from '../lib/formTypes.ts';
import { RetirementForm } from './RetirementForm.tsx';

const TODAY = '2026-12-20';

function fixtureAssumptions(): AssumptionsConfig {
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
        { id: 'cautious', nominalGrowth: 0.03, statePensionAgeShiftMonths: 12 },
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
        rest_of_uk: [
          { upTo: 50270, rate: 0.2 },
          { upTo: 125140, rate: 0.4 },
          { upTo: null, rate: 0.45 },
        ],
        scotland: [
          { upTo: 16537, rate: 0.19 },
          { upTo: null, rate: 0.48 },
        ],
      },
    },
    statePensionAgeTable: [{ dobFrom: null, dobTo: null, years: 67, months: 0 }],
    sources: [],
  };
}

describe('RetirementForm', () => {
  it('shows no error messages before any field has been touched', () => {
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the fix-the-fields message when the form is invalid', () => {
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    expect(screen.getByText('Fix the highlighted fields to see your results.')).toBeInTheDocument();
  });

  it('shows a field error after that field is blurred empty', async () => {
    const user = userEvent.setup();
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    const salaryInput = screen.getByLabelText('Yearly salary before tax');
    await user.click(salaryInput);
    await user.tab();
    expect(screen.getByText("Enter your yearly salary before tax, more than £0.")).toBeInTheDocument();
  });

  it('shows a warning (not an error) for a value that is valid but unusual', async () => {
    const user = userEvent.setup();
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    const salaryInput = screen.getByLabelText('Yearly salary before tax');
    await user.type(salaryInput, '5000');
    await user.tab();
    expect(
      screen.getByText('Below the qualifying earnings lower limit, so contributions on this basis would be £0.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('only shows the employer match cap field once matching is enabled', async () => {
    const user = userEvent.setup();
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    expect(screen.queryByLabelText('Employer match cap')).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Yes' }));
    expect(screen.getByLabelText('Employer match cap')).toBeInTheDocument();
  });

  it('keeps the advanced settings section collapsed by default', () => {
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    const details = screen.getByText('Advanced settings').closest('details');
    expect(details).not.toHaveAttribute('open');
  });

  it('computes results once every field is filled in validly', async () => {
    const user = userEvent.setup();
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);

    await user.type(screen.getByLabelText('Day'), '15');
    await user.type(screen.getByLabelText('Month'), '6');
    await user.type(screen.getByLabelText('Year'), '1980');
    await user.click(screen.getByRole('radio', { name: 'England, Wales or Northern Ireland' }));
    await user.type(screen.getByLabelText('Yearly salary before tax'), '40000');
    await user.type(screen.getByLabelText('Current pension pot'), '10000');
    await user.type(screen.getByLabelText('How much of your salary do you contribute to your pension?'), '5');
    await user.type(screen.getByLabelText("Age you'd like to retire"), '67');
    await user.type(
      screen.getByLabelText("Income you'd like in retirement (after tax, today's money)"),
      '25000',
    );
    await user.tab();

    expect(await screen.findByRole('heading', { name: 'Your results' })).toBeInTheDocument();
    expect(screen.queryByText('Fix the highlighted fields to see your results.')).not.toBeInTheDocument();
  });
});

describe('RetirementForm - sessionStorage restore', () => {
  function storedRaw(): RawFormState {
    return {
      dobDay: '3',
      dobMonth: '4',
      dobYear: '1975',
      region: 'scotland',
      salary: '52000',
      currentPot: '20000',
      ownContributionPercent: '7',
      employerFixedPercent: '4',
      employerMatchEnabled: false,
      employerMatchCapPercent: '',
      employerMatchRatio: '1',
      retirementAge: '65',
      targetIncomeAmount: '18000',
      targetIncomePeriod: 'year',
      planEndAge: '95',
      earningsBasis: 'qualifying_earnings',
      inflation: '0.02',
      annualFee: '0.005',
      growthCautious: '0.03',
      growthCentral: '0.05',
      growthOptimistic: '0.08',
    };
  }

  it('restores previously saved input on mount', () => {
    saveFormState(storedRaw());
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);

    expect(screen.getByLabelText('Day', { exact: true })).toHaveValue(3);
    expect(screen.getByLabelText('Yearly salary before tax')).toHaveValue(52000);
    expect(screen.getByRole('radio', { name: 'Scotland' })).toBeChecked();
  });

  it('saves on blur (not on every keystroke), so a later mount restores it', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    const salaryInput = screen.getByLabelText('Yearly salary before tax');
    await user.type(salaryInput, '61000');
    expect(sessionStorage.getItem('rc.inputs.v1')).toBeNull();

    await user.tab();
    expect(sessionStorage.getItem('rc.inputs.v1')).not.toBeNull();

    unmount();
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    expect(screen.getByLabelText('Yearly salary before tax')).toHaveValue(61000);
  });

  it('falls back to defaults when the stored version does not match', () => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 999, data: storedRaw() }));
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    expect(screen.getByLabelText('Yearly salary before tax')).toHaveValue(null);
  });

  it('falls back to defaults when the stored shape does not match', () => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, data: { nonsense: true } }));
    render(<RetirementForm assumptions={fixtureAssumptions()} today={TODAY} />);
    expect(screen.getByLabelText('Yearly salary before tax')).toHaveValue(null);
  });
});

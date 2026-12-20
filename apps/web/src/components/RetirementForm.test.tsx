import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AssumptionsConfig } from 'shared';
import { describe, expect, it } from 'vitest';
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
    await user.type(screen.getByLabelText('Your contribution'), '5');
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

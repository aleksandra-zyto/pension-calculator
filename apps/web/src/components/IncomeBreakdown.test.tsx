import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IncomeBreakdown } from './IncomeBreakdown.tsx';

const phase1 = { targetNetAnnual: 25000, statePensionAnnual: 0, withdrawalAnnual: 18000, incomeTaxAnnual: 500 };
const phase2 = { targetNetAnnual: 25000, statePensionAnnual: 12547.6, withdrawalAnnual: 20526.96, incomeTaxAnnual: 3074.56 };

describe('IncomeBreakdown', () => {
  it('renders both phases when retiring before State Pension age', () => {
    render(
      <IncomeBreakdown
        incomeBreakdown={{ phase1, phase2 }}
        retirementAge={60}
        statePensionAge={67}
        planEndAge={95}
      />,
    );
    expect(screen.getByText(/From age 60 to 67/)).toBeInTheDocument();
    expect(screen.getByText(/From age 67 to 95/)).toBeInTheDocument();
    expect(screen.getAllByText('£25,000 a year')).toHaveLength(2);
    expect(screen.getByText('£20,527 a year')).toBeInTheDocument();
  });

  it('renders only phase 2 when retiring at or after State Pension age', () => {
    render(
      <IncomeBreakdown
        incomeBreakdown={{ phase2 }}
        retirementAge={67}
        statePensionAge={67}
        planEndAge={95}
      />,
    );
    expect(screen.queryByText(/before your State Pension starts/)).not.toBeInTheDocument();
    expect(screen.getByText(/From age 67 to 95/)).toBeInTheDocument();
  });

  it('shows zero State Pension in phase 1 and the real amount in phase 2', () => {
    render(
      <IncomeBreakdown
        incomeBreakdown={{ phase1, phase2 }}
        retirementAge={60}
        statePensionAge={67}
        planEndAge={95}
      />,
    );
    expect(screen.getByText('£0 a year')).toBeInTheDocument();
    expect(screen.getByText('£12,548 a year')).toBeInTheDocument();
  });
});

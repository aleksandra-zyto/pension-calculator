import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmployerMatchNudge } from './EmployerMatchNudge.tsx';

describe('EmployerMatchNudge', () => {
  it('renders nothing when there is no nudge', () => {
    const { container } = render(<EmployerMatchNudge nudge={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the unclaimed amount and the percent needed to claim it in full', () => {
    render(
      <EmployerMatchNudge
        nudge={{ unclaimedAnnual: 1012.8, unclaimedMonthly: 84.4, ownPercentNeededToClaimInFull: 5 }}
      />,
    );
    expect(screen.getByText(/£84 a month/)).toBeInTheDocument();
    expect(screen.getByText(/£1,013 a year/)).toBeInTheDocument();
    expect(screen.getByText(/Contribute 5% to claim it in full/)).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Levers } from './Levers.tsx';

describe('Levers', () => {
  it('renders nothing when there are no levers', () => {
    const { container } = render(<Levers levers={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when both lever lists are empty', () => {
    const { container } = render(<Levers levers={{ retireLater: [], lowerTarget: [] }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows retire-later options with the gap closed', () => {
    render(
      <Levers
        levers={{
          retireLater: [
            {
              retirementAge: 68,
              yearsLater: 1,
              gapAtRetirement: 100000,
              gapReduction: 50000,
              status: 'short',
              extraTakeHomeMonthly: 200,
              extraIntoPotMonthly: 250,
            },
          ],
          lowerTarget: [],
        }}
      />,
    );
    expect(screen.getByText(/Retire at 68 \(1 year later\): closes £50,000 of the gap\./)).toBeInTheDocument();
  });

  it('shows lower-target options and notes when a lever reaches on_track', () => {
    render(
      <Levers
        levers={{
          retireLater: [],
          lowerTarget: [
            {
              targetIncomeAnnual: 22500,
              percentReduction: 10,
              gapAtRetirement: -1000,
              gapReduction: 101000,
              status: 'on_track',
              extraTakeHomeMonthly: 0,
              extraIntoPotMonthly: 0,
            },
          ],
        }}
      />,
    );
    expect(
      screen.getByText(/Lower your target by 10% \(to £22,500 a year\): closes £101,000 of the gap and puts you on track\./),
    ).toBeInTheDocument();
  });
});

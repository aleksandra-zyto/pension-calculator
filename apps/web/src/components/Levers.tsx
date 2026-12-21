import type { LowerTargetLever, RetireLaterLever } from 'engine';
import { formatPounds } from '../lib/format.ts';

export function Levers({
  levers,
}: {
  levers: { retireLater: RetireLaterLever[]; lowerTarget: LowerTargetLever[] } | null;
}) {
  if (!levers || (levers.retireLater.length === 0 && levers.lowerTarget.length === 0)) {
    return null;
  }

  return (
    <section role="status">
      <h2>Reaching this target by saving alone would be a big ask</h2>
      <p>Here's how retiring later or lowering your target would change things:</p>

      {levers.retireLater.length > 0 && (
        <>
          <h3>Retire later</h3>
          <ul>
            {levers.retireLater.map((lever) => (
              <li key={lever.retirementAge}>
                Retire at {lever.retirementAge} ({lever.yearsLater} year{lever.yearsLater === 1 ? '' : 's'} later):
                closes {formatPounds(Math.max(0, lever.gapReduction))} of the gap
                {lever.status === 'on_track' ? ' and puts you on track' : ''}.
              </li>
            ))}
          </ul>
        </>
      )}

      {levers.lowerTarget.length > 0 && (
        <>
          <h3>Lower your target</h3>
          <ul>
            {levers.lowerTarget.map((lever) => (
              <li key={lever.percentReduction}>
                Lower your target by {lever.percentReduction}% (to {formatPounds(lever.targetIncomeAnnual)} a year):
                closes {formatPounds(Math.max(0, lever.gapReduction))} of the gap
                {lever.status === 'on_track' ? ' and puts you on track' : ''}.
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

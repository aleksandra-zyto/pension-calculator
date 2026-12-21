import type { EmployerMatchNudge as EmployerMatchNudgeData } from 'engine';
import { formatPercent, formatPounds } from '../lib/format.ts';

export function EmployerMatchNudge({ nudge }: { nudge: EmployerMatchNudgeData | null }) {
  if (!nudge) {
    return null;
  }

  return (
    <p role="status">
      You're leaving about {formatPounds(nudge.unclaimedMonthly)} a month (
      {formatPounds(nudge.unclaimedAnnual)} a year) of employer match unclaimed. Contribute{' '}
      {formatPercent(nudge.ownPercentNeededToClaimInFull / 100)} to claim it in full.
    </p>
  );
}

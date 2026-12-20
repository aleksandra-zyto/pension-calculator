import type { ScenarioSeries } from 'shared';
import { accumulateSeries, decumulate } from './simulate.ts';

/**
 * Yearly-sampled projected and required pot paths, from the current age to
 * the plan-end age. `required` is null when there is no x* (unreachable).
 */
export function buildScenarioSeries(params: {
  a0: number;
  E: number;
  R: number;
  currentPot: number;
  rm: number;
  N: number;
  withdrawalSchedule: number[];
  monthlyContributionActual: number;
  monthlyContributionRequired: number | null;
}): ScenarioSeries {
  const { a0, E, currentPot, rm, N, withdrawalSchedule, monthlyContributionActual, monthlyContributionRequired } =
    params;

  const buildTimeline = (monthlyContribution: number): number[] => {
    const accumulationMonthly = accumulateSeries(currentPot, monthlyContribution, rm, N);
    const { potAfterEachMonth } = decumulate(
      accumulationMonthly[accumulationMonthly.length - 1],
      withdrawalSchedule,
      rm,
    );
    return [...accumulationMonthly, ...potAfterEachMonth];
  };

  const projectedTimeline = buildTimeline(monthlyContributionActual);
  const requiredTimeline =
    monthlyContributionRequired === null ? null : buildTimeline(monthlyContributionRequired);

  const ages: number[] = [];
  const projected: number[] = [];
  const required: number[] | null = requiredTimeline === null ? null : [];

  const startAge = Math.round(a0);
  for (let age = startAge; age <= E; age++) {
    const monthIndex = Math.min(
      Math.max(Math.round((age - a0) * 12), 0),
      projectedTimeline.length - 1,
    );
    ages.push(age);
    projected.push(projectedTimeline[monthIndex]);
    if (requiredTimeline !== null && required !== null) {
      required.push(requiredTimeline[monthIndex]);
    }
  }

  return { ages, projected, required };
}

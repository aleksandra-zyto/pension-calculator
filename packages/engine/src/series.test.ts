import { describe, expect, it } from 'vitest';
import { buildScenarioSeries } from './series.ts';
import { accumulate, requiredPot } from './simulate.ts';

describe('buildScenarioSeries', () => {
  const base = {
    a0: 45.3,
    E: 95,
    R: 67,
    currentPot: 10000,
    rm: 0,
    N: Math.round((67 - 45.3) * 12),
    withdrawalSchedule: Array(Math.round((95 - 67) * 12)).fill(500),
  };

  it('starts at the current age, rounded, and ends at the plan-end age', () => {
    const series = buildScenarioSeries({
      ...base,
      monthlyContributionActual: 100,
      monthlyContributionRequired: 100,
    });
    expect(series.ages[0]).toBe(45);
    expect(series.ages[series.ages.length - 1]).toBe(95);
  });

  it('has one projected and required value per age', () => {
    const series = buildScenarioSeries({
      ...base,
      monthlyContributionActual: 100,
      monthlyContributionRequired: 100,
    });
    expect(series.projected).toHaveLength(series.ages.length);
    expect(series.required).toHaveLength(series.ages.length);
  });

  it('projected starts at the current pot', () => {
    const series = buildScenarioSeries({
      ...base,
      monthlyContributionActual: 100,
      monthlyContributionRequired: 100,
    });
    expect(series.projected[0]).toBeCloseTo(10000, 6);
  });

  it('projected at retirement age matches a direct accumulate() call', () => {
    const series = buildScenarioSeries({
      ...base,
      monthlyContributionActual: 100,
      monthlyContributionRequired: 100,
    });
    const retirementIndex = series.ages.indexOf(67);
    const expected = accumulate(base.currentPot, 100, base.rm, base.N);
    expect(series.projected[retirementIndex]).toBeCloseTo(expected, 6);
  });

  it('is null for required when monthlyContributionRequired is null (unreachable)', () => {
    const series = buildScenarioSeries({
      ...base,
      monthlyContributionActual: 100,
      monthlyContributionRequired: null,
    });
    expect(series.required).toBeNull();
  });

  it('required ends near zero at the plan-end age, for a contribution that exactly meets the required pot', () => {
    const neededPot = requiredPot(base.withdrawalSchedule, base.rm);
    const monthlyContributionRequired = (neededPot - base.currentPot) / base.N;
    const series = buildScenarioSeries({
      ...base,
      monthlyContributionActual: 50,
      monthlyContributionRequired,
    });
    const required = series.required as number[];
    expect(required[required.length - 1]).toBeCloseTo(0, 0);
  });
});

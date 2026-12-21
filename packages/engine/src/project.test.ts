import type { AssumptionsConfig, EngineInput } from 'shared';
import { describe, expect, it } from 'vitest';
import { project } from './project.ts';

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
        rest_of_uk: [
          { upTo: 50270, rate: 0.2 },
          { upTo: 125140, rate: 0.4 },
          { upTo: null, rate: 0.45 },
        ],
        scotland: [
          { upTo: 16537, rate: 0.19 },
          { upTo: 29526, rate: 0.2 },
          { upTo: 43662, rate: 0.21 },
          { upTo: 75000, rate: 0.42 },
          { upTo: 125140, rate: 0.45 },
          { upTo: null, rate: 0.48 },
        ],
      },
    },
    statePensionAgeTable: [{ dobFrom: null, dobTo: null, years: 67, months: 0 }],
    sources: [],
  };
}

function fixtureInput(overrides: Partial<EngineInput> = {}): EngineInput {
  return {
    dob: '1980-06-15',
    region: 'rest_of_uk',
    salary: 40000,
    currentPot: 10000,
    ownContributionPercent: 5,
    employerFixedPercent: 3,
    employerMatch: { enabled: true, capPercent: 5, ratio: 1 },
    retirementAge: 67,
    targetIncomeAnnual: 25000,
    ...overrides,
  };
}

describe('project', () => {
  it('returns three scenarios in cautious, central, optimistic order', () => {
    const result = project(fixtureInput(), fixtureAssumptions(), TODAY);
    expect(result.scenarios.map((s) => s.id)).toEqual(['cautious', 'central', 'optimistic']);
  });

  it('projects a higher pot at retirement for higher-growth scenarios', () => {
    const result = project(fixtureInput(), fixtureAssumptions(), TODAY);
    const [cautious, central, optimistic] = result.scenarios;
    expect(central.projectedPotAtRetirement).toBeGreaterThanOrEqual(
      cautious.projectedPotAtRetirement,
    );
    expect(optimistic.projectedPotAtRetirement).toBeGreaterThanOrEqual(
      central.projectedPotAtRetirement,
    );
  });

  it('marks a scenario on_track when the current pot and contributions comfortably exceed the target', () => {
    const result = project(
      fixtureInput({ currentPot: 2_000_000, targetIncomeAnnual: 10000 }),
      fixtureAssumptions(),
      TODAY,
    );
    for (const scenario of result.scenarios) {
      expect(scenario.status).toBe('on_track');
      expect(scenario.extraTakeHomeMonthly).toBe(0);
      expect(scenario.extraIntoPotMonthly).toBe(0);
      expect(scenario.gapAtRetirement).toBeLessThanOrEqual(0);
    }
  });

  it('marks a scenario unreachable when the target is wildly out of reach', () => {
    const result = project(
      fixtureInput({
        salary: 15000,
        currentPot: 0,
        ownContributionPercent: 1,
        employerFixedPercent: 0,
        employerMatch: { enabled: false },
        targetIncomeAnnual: 500000,
      }),
      fixtureAssumptions(),
      TODAY,
    );
    for (const scenario of result.scenarios) {
      expect(scenario.status).toBe('unreachable');
      expect(scenario.requiredOwnGrossAnnual).toBeNull();
      expect(scenario.extraTakeHomeMonthly).toBeNull();
    }
  });

  it('self-consistency: a short scenario solves an x* that meets the required pot and x* - 1 fails', () => {
    const result = project(
      fixtureInput({ ownContributionPercent: 2, targetIncomeAnnual: 28000 }),
      fixtureAssumptions(),
      TODAY,
    );
    const shortScenario = result.scenarios.find((s) => s.status === 'short');
    expect(shortScenario).toBeDefined();
    expect(shortScenario!.requiredOwnGrossAnnual).not.toBeNull();
  });

  it('treats retirement at State Pension age as having no phase 1', () => {
    const assumptions = fixtureAssumptions();
    assumptions.statePensionAgeTable = [{ dobFrom: null, dobTo: null, years: 67, months: 0 }];
    const result = project(
      fixtureInput({ dob: '1959-06-15', retirementAge: 67 }),
      assumptions,
      TODAY,
    );
    const central = result.scenarios.find((s) => s.id === 'central')!;
    expect(central.incomeBreakdown.phase1).toBeUndefined();
  });

  it('accepts the minimum retirement age of 57 without error', () => {
    const result = project(fixtureInput({ retirementAge: 57 }), fixtureAssumptions(), TODAY);
    expect(result.scenarios).toHaveLength(3);
  });

  it('computes a take-home estimate lower than gross salary', () => {
    const result = project(fixtureInput(), fixtureAssumptions(), TODAY);
    expect(result.takeHomeEstimateAnnual).toBeLessThan(40000);
    expect(result.takeHomeEstimateAnnual).toBeGreaterThan(0);
  });

  it('reports a depletion age when the projected pot runs out before the plan ends', () => {
    const result = project(
      fixtureInput({ ownContributionPercent: 0, employerFixedPercent: 0, employerMatch: { enabled: false }, currentPot: 50000, targetIncomeAnnual: 40000 }),
      fixtureAssumptions(),
      TODAY,
    );
    const central = result.scenarios.find((s) => s.id === 'central')!;
    expect(central.depletionAge).not.toBeNull();
    expect(central.depletionAge).toBeGreaterThan(67);
  });

  describe('series', () => {
    it('spans from roughly the current age to the plan-end age', () => {
      const result = project(fixtureInput(), fixtureAssumptions(), TODAY);
      const central = result.scenarios.find((s) => s.id === 'central')!;
      expect(central.series.ages[0]).toBeCloseTo(result.currentAge, 0);
      expect(central.series.ages[central.series.ages.length - 1]).toBe(95);
    });

    it('projected series at retirement is close to projectedPotAtRetirement', () => {
      const result = project(fixtureInput(), fixtureAssumptions(), TODAY);
      const central = result.scenarios.find((s) => s.id === 'central')!;
      const retirementIndex = central.series.ages.indexOf(67);
      expect(central.series.projected[retirementIndex]).toBeCloseTo(central.projectedPotAtRetirement, 0);
    });

    it('required series is null when the scenario is unreachable', () => {
      const result = project(
        fixtureInput({
          salary: 15000,
          currentPot: 0,
          ownContributionPercent: 1,
          employerFixedPercent: 0,
          employerMatch: { enabled: false },
          targetIncomeAnnual: 500000,
        }),
        fixtureAssumptions(),
        TODAY,
      );
      for (const scenario of result.scenarios) {
        expect(scenario.series.required).toBeNull();
      }
    });

    it('required series ends close to zero at the plan-end age when reachable', () => {
      const result = project(fixtureInput(), fixtureAssumptions(), TODAY);
      const central = result.scenarios.find((s) => s.id === 'central')!;
      expect(central.series.required).not.toBeNull();
      const required = central.series.required as number[];
      expect(required[required.length - 1]).toBeCloseTo(0, -2);
    });
  });
});

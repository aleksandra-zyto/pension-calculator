import type { AssumptionsConfig, EngineInput, IncomeBreakdownPhase, ProjectionResult, ScenarioResult } from 'shared';
import {
  earningsBase,
  employerAnnual,
  matchPercent,
  monthlyContribution,
  ownGrossAnnual,
} from './contributions.ts';
import { ageInYearsFractional } from './dates.ts';
import { monthlyRate, realAnnualReturn } from './returns.ts';
import { buildScenarioSeries } from './series.ts';
import { accumulate, decumulate, requiredPot } from './simulate.ts';
import { solveExtraContribution } from './solver.ts';
import { statePensionAgeFractional } from './statePensionAge.ts';
import { estimateTakeHomeAnnual } from './takeHome.ts';
import { grossWithdrawalForNet, incomeTax } from './tax.ts';

export function project(
  input: EngineInput,
  assumptions: AssumptionsConfig,
  today: string,
): ProjectionResult {
  const a0 = ageInYearsFractional(input.dob, today);
  const R = input.retirementAge;
  const E = input.planEndAge ?? assumptions.economics.defaultPlanEndAge;
  const basis = input.earningsBasis ?? 'qualifying_earnings';
  const B = earningsBase(
    input.salary,
    basis,
    assumptions.pension.autoEnrolment.lowerLimit,
    assumptions.pension.autoEnrolment.upperLimit,
  );
  const bands = assumptions.tax.regions[input.region];
  const personalAllowance = assumptions.tax.personalAllowance;
  const statePensionAnnual = assumptions.pension.statePensionWeekly * assumptions.pension.weeksPerYear;
  const taxFreeFraction = assumptions.pension.taxFreeFraction;
  const annualAllowance = assumptions.pension.annualAllowance;

  const xCurrent = ownGrossAnnual(input.ownContributionPercent, B);

  const employerAnnualAt = (x: number) => {
    const ownPercentAtX = B > 0 ? (x / B) * 100 : 0;
    const match = matchPercent(
      ownPercentAtX,
      input.employerMatch.ratio ?? 1,
      input.employerMatch.capPercent ?? 0,
      input.employerMatch.enabled,
    );
    return employerAnnual(input.employerFixedPercent, match, B);
  };

  const takeHomeEstimateAnnual = estimateTakeHomeAnnual(
    input.salary,
    xCurrent,
    personalAllowance,
    bands,
  );

  const scenarios: ScenarioResult[] = assumptions.economics.scenarios.map((scenario) => {
    const g = input.growthOverrides?.[scenario.id] ?? scenario.nominalGrowth;
    const i = input.inflationOverride ?? assumptions.economics.inflation;
    const fee = input.annualFeeOverride ?? assumptions.economics.annualFee;
    const realReturn = realAnnualReturn(g, i, fee);
    const rm = monthlyRate(realReturn);

    const S = statePensionAgeFractional(
      input.dob,
      assumptions.statePensionAgeTable,
      scenario.statePensionAgeShiftMonths,
    );

    const N = Math.round((R - a0) * 12);
    const K1 = Math.max(0, Math.round((S - R) * 12));
    const K2 = Math.max(0, Math.round((E - Math.max(R, S)) * 12));

    const potAtContribution = (x: number) => {
      const c = monthlyContribution(x, employerAnnualAt(x));
      return accumulate(input.currentPot, c, rm, N);
    };
    const projectedPotAtRetirement = potAtContribution(xCurrent);

    const w1 =
      K1 > 0
        ? grossWithdrawalForNet(input.targetIncomeAnnual, 0, personalAllowance, bands, taxFreeFraction)
        : 0;
    const w2 = grossWithdrawalForNet(
      input.targetIncomeAnnual,
      statePensionAnnual,
      personalAllowance,
      bands,
      taxFreeFraction,
    );

    const withdrawalSchedule = [
      ...Array<number>(K1).fill(w1 / 12),
      ...Array<number>(K2).fill(w2 / 12),
    ];
    const requiredPotAtRetirement = requiredPot(withdrawalSchedule, rm);

    const solverResult = solveExtraContribution({
      xCurrent,
      potAtContribution,
      employerAnnualAt,
      requiredPot: requiredPotAtRetirement,
      salary: input.salary,
      annualAllowance,
    });

    const { depletionMonthIndex } = decumulate(projectedPotAtRetirement, withdrawalSchedule, rm);
    const depletionAge = depletionMonthIndex === null ? null : R + depletionMonthIndex / 12;

    const monthlyContributionRequired =
      solverResult.xStar === null
        ? null
        : monthlyContribution(solverResult.xStar, employerAnnualAt(solverResult.xStar));

    const series = buildScenarioSeries({
      a0,
      E,
      R,
      currentPot: input.currentPot,
      rm,
      N,
      withdrawalSchedule,
      monthlyContributionActual: monthlyContribution(xCurrent, employerAnnualAt(xCurrent)),
      monthlyContributionRequired,
    });

    const phase2: IncomeBreakdownPhase = {
      targetNetAnnual: input.targetIncomeAnnual,
      statePensionAnnual,
      withdrawalAnnual: w2,
      incomeTaxAnnual: incomeTax(
        statePensionAnnual + (1 - taxFreeFraction) * w2,
        personalAllowance,
        bands,
      ),
    };
    const phase1: IncomeBreakdownPhase | undefined =
      K1 > 0
        ? {
            targetNetAnnual: input.targetIncomeAnnual,
            statePensionAnnual: 0,
            withdrawalAnnual: w1,
            incomeTaxAnnual: incomeTax((1 - taxFreeFraction) * w1, personalAllowance, bands),
          }
        : undefined;

    return {
      id: scenario.id,
      nominalGrowth: g,
      realReturn,
      statePensionAge: S,
      requiredPot: requiredPotAtRetirement,
      projectedPotAtRetirement,
      gapAtRetirement: requiredPotAtRetirement - projectedPotAtRetirement,
      status: solverResult.status,
      extraTakeHomeMonthly: solverResult.extraTakeHomeMonthly,
      extraIntoPotMonthly: solverResult.extraIntoPotMonthly,
      requiredOwnGrossAnnual: solverResult.xStar,
      depletionAge,
      incomeBreakdown: phase1 ? { phase1, phase2 } : { phase2 },
      series,
    };
  });

  return {
    currentAge: a0,
    takeHomeEstimateAnnual,
    scenarios,
  };
}

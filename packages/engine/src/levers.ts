import type { AssumptionsConfig, EngineInput, ScenarioResult, ScenarioStatus } from 'shared';
import { project } from './project.ts';

const TARGET_REDUCTION_STEPS = [10, 20, 30];
const MAX_YEARS_LATER = 5;

export interface LeverOutcome {
  gapAtRetirement: number;
  gapReduction: number;
  status: ScenarioStatus;
  extraTakeHomeMonthly: number | null;
  extraIntoPotMonthly: number | null;
}

export interface RetireLaterLever extends LeverOutcome {
  retirementAge: number;
  yearsLater: number;
}

export interface LowerTargetLever extends LeverOutcome {
  targetIncomeAnnual: number;
  percentReduction: number;
}

function findScenario(input: EngineInput, assumptions: AssumptionsConfig, today: string, scenarioId: ScenarioResult['id']): ScenarioResult {
  return project(input, assumptions, today).scenarios.find((s) => s.id === scenarioId)!;
}

/**
 * Re-runs the engine with retirement age +1 to +5 and with the target
 * reduced in 10% steps, pure engine calls with no new maths, so the user
 * can see the change in shortfall and extra-to-save for each option.
 */
export function computeLevers(
  input: EngineInput,
  assumptions: AssumptionsConfig,
  today: string,
  scenarioId: ScenarioResult['id'],
): { retireLater: RetireLaterLever[]; lowerTarget: LowerTargetLever[] } {
  const baseline = findScenario(input, assumptions, today, scenarioId);
  const planEndAge = input.planEndAge ?? assumptions.economics.defaultPlanEndAge;

  const retireLater: RetireLaterLever[] = [];
  for (let yearsLater = 1; yearsLater <= MAX_YEARS_LATER; yearsLater++) {
    const retirementAge = input.retirementAge + yearsLater;
    if (retirementAge > assumptions.pension.maximumRetirementAge || retirementAge >= planEndAge) {
      break;
    }
    const scenario = findScenario({ ...input, retirementAge }, assumptions, today, scenarioId);
    retireLater.push({
      retirementAge,
      yearsLater,
      gapAtRetirement: scenario.gapAtRetirement,
      gapReduction: baseline.gapAtRetirement - scenario.gapAtRetirement,
      status: scenario.status,
      extraTakeHomeMonthly: scenario.extraTakeHomeMonthly,
      extraIntoPotMonthly: scenario.extraIntoPotMonthly,
    });
  }

  const statePensionAnnual = assumptions.pension.statePensionWeekly * assumptions.pension.weeksPerYear;
  const lowerTarget: LowerTargetLever[] = [];
  for (const percentReduction of TARGET_REDUCTION_STEPS) {
    const targetIncomeAnnual = input.targetIncomeAnnual * (1 - percentReduction / 100);
    if (targetIncomeAnnual < statePensionAnnual) {
      break;
    }
    const scenario = findScenario({ ...input, targetIncomeAnnual }, assumptions, today, scenarioId);
    lowerTarget.push({
      targetIncomeAnnual,
      percentReduction,
      gapAtRetirement: scenario.gapAtRetirement,
      gapReduction: baseline.gapAtRetirement - scenario.gapAtRetirement,
      status: scenario.status,
      extraTakeHomeMonthly: scenario.extraTakeHomeMonthly,
      extraIntoPotMonthly: scenario.extraIntoPotMonthly,
    });
  }

  return { retireLater, lowerTarget };
}

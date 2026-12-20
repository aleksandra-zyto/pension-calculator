import type { AssumptionsConfig } from 'shared';
import type { RawFormState } from './formTypes.ts';

export function defaultRawFormState(assumptions: AssumptionsConfig): RawFormState {
  const scenario = (id: 'cautious' | 'central' | 'optimistic') =>
    String(assumptions.economics.scenarios.find((s) => s.id === id)?.nominalGrowth ?? '');

  return {
    dobDay: '',
    dobMonth: '',
    dobYear: '',
    region: '',
    salary: '',
    currentPot: '',
    ownContributionPercent: '',
    employerFixedPercent: '3',
    employerMatchEnabled: false,
    employerMatchCapPercent: '',
    employerMatchRatio: '1',
    retirementAge: '',
    targetIncomeAmount: '',
    targetIncomePeriod: 'year',
    planEndAge: String(assumptions.economics.defaultPlanEndAge),
    earningsBasis: 'qualifying_earnings',
    inflation: String(assumptions.economics.inflation),
    annualFee: String(assumptions.economics.annualFee),
    growthCautious: scenario('cautious'),
    growthCentral: scenario('central'),
    growthOptimistic: scenario('optimistic'),
  };
}

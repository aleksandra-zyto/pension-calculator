export interface RawFormState {
  dobDay: string;
  dobMonth: string;
  dobYear: string;
  region: 'scotland' | 'rest_of_uk' | '';
  salary: string;
  currentPot: string;
  ownContributionPercent: string;
  employerFixedPercent: string;
  employerMatchEnabled: boolean;
  employerMatchCapPercent: string;
  employerMatchRatio: string;
  retirementAge: string;
  targetIncomeAmount: string;
  targetIncomePeriod: 'year' | 'month';
  planEndAge: string;
  earningsBasis: 'qualifying_earnings' | 'full_salary';
  inflation: string;
  annualFee: string;
  growthCautious: string;
  growthCentral: string;
  growthOptimistic: string;
}

export type FieldKey =
  | 'dob'
  | 'region'
  | 'salary'
  | 'currentPot'
  | 'ownContributionPercent'
  | 'employerFixedPercent'
  | 'employerMatchCapPercent'
  | 'retirementAge'
  | 'targetIncomeAnnual'
  | 'planEndAge'
  | 'growthCautious'
  | 'growthCentral'
  | 'growthOptimistic';

export type FieldMessages = Partial<Record<FieldKey, string>>;

export interface ValidationResult {
  errors: FieldMessages;
  warnings: FieldMessages;
}

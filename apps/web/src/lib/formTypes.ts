import { z } from 'zod';

export const rawFormStateSchema = z.object({
  dobDay: z.string(),
  dobMonth: z.string(),
  dobYear: z.string(),
  region: z.enum(['scotland', 'rest_of_uk', '']),
  salary: z.string(),
  currentPot: z.string(),
  ownContributionPercent: z.string(),
  employerFixedPercent: z.string(),
  employerMatchEnabled: z.boolean(),
  employerMatchCapPercent: z.string(),
  employerMatchRatio: z.string(),
  retirementAge: z.string(),
  targetIncomeAmount: z.string(),
  targetIncomePeriod: z.enum(['year', 'month']),
  planEndAge: z.string(),
  earningsBasis: z.enum(['qualifying_earnings', 'full_salary']),
  inflation: z.string(),
  annualFee: z.string(),
  growthCautious: z.string(),
  growthCentral: z.string(),
  growthOptimistic: z.string(),
});

export type RawFormState = z.infer<typeof rawFormStateSchema>;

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

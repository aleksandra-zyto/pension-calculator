import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected an ISO date (YYYY-MM-DD)');

export const regionSchema = z.enum(['scotland', 'rest_of_uk']);
export type Region = z.infer<typeof regionSchema>;

export const earningsBasisSchema = z.enum(['qualifying_earnings', 'full_salary']);
export type EarningsBasisInput = z.infer<typeof earningsBasisSchema>;

export const employerMatchSchema = z.object({
  enabled: z.boolean(),
  capPercent: z.number().min(0).max(100).optional(),
  ratio: z.number().positive().optional(),
});

export const engineInputSchema = z.object({
  dob: isoDate,
  region: regionSchema,
  salary: z.number().positive(),
  currentPot: z.number().nonnegative(),
  ownContributionPercent: z.number().min(0).max(100),
  employerFixedPercent: z.number().min(0).max(100),
  employerMatch: employerMatchSchema,
  retirementAge: z.number().int().min(57).max(75),
  targetIncomeAnnual: z.number().positive(),
  planEndAge: z.number().int().positive().optional(),
  earningsBasis: earningsBasisSchema.optional(),
  inflationOverride: z.number().optional(),
  annualFeeOverride: z.number().optional(),
  growthOverrides: z
    .object({
      cautious: z.number().optional(),
      central: z.number().optional(),
      optimistic: z.number().optional(),
    })
    .optional(),
});

export type EngineInput = z.infer<typeof engineInputSchema>;

import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected an ISO date (YYYY-MM-DD)');

const scenarioSchema = z.object({
  id: z.enum(['cautious', 'central', 'optimistic']),
  nominalGrowth: z.number(),
  statePensionAgeShiftMonths: z.number().int(),
});

const economicsSchema = z
  .object({
    inflation: z.number(),
    annualFee: z.number(),
    defaultPlanEndAge: z.number().int().positive(),
    minimumIncomeStandardGrossAnnual: z.number().positive(),
    scenarios: z.array(scenarioSchema).length(3),
  })
  .superRefine((economics, ctx) => {
    const ids = economics.scenarios.map((s) => s.id);
    for (const required of ['cautious', 'central', 'optimistic'] as const) {
      if (!ids.includes(required)) {
        ctx.addIssue({
          code: 'custom',
          message: `scenarios is missing the "${required}" scenario`,
          path: ['scenarios'],
        });
      }
    }
  });

const taxBandSchema = z.object({
  upTo: z.number().positive().nullable(),
  rate: z.number().min(0).max(1),
});

const pensionSchema = z.object({
  statePensionWeekly: z.number().nonnegative(),
  weeksPerYear: z.number().int().positive(),
  minimumRetirementAge: z.number().int().positive(),
  maximumRetirementAge: z.number().int().positive(),
  taxFreeFraction: z.number().min(0).max(1),
  annualAllowance: z.number().positive(),
  lumpSumAllowanceWarnPot: z.number().positive(),
  reliefRate: z.number().min(0).max(1),
  autoEnrolment: z.object({
    lowerLimit: z.number().nonnegative(),
    upperLimit: z.number().positive(),
    trigger: z.number().nonnegative(),
  }),
});

const taxSchema = z.object({
  personalAllowance: z.number().nonnegative(),
  regions: z.object({
    rest_of_uk: z.array(taxBandSchema).min(1),
    scotland: z.array(taxBandSchema).min(1),
  }),
});

const statePensionAgeRowSchema = z.object({
  dobFrom: isoDate.nullable(),
  dobTo: isoDate.nullable(),
  years: z.number().int().nonnegative(),
  months: z.number().int().min(0).max(11),
});

const sourceSchema = z.object({
  key: z.string().min(1),
  url: z.url(),
});

export const assumptionsConfigSchema = z.object({
  version: z.string().min(1),
  validFrom: isoDate,
  validTo: isoDate.optional(),
  asOf: isoDate,
  economics: economicsSchema,
  pension: pensionSchema,
  tax: taxSchema,
  statePensionAgeTable: z.array(statePensionAgeRowSchema).min(1),
  sources: z.array(sourceSchema),
});

export type AssumptionsConfig = z.infer<typeof assumptionsConfigSchema>;
export type ScenarioAssumptions = z.infer<typeof scenarioSchema>;
export type TaxBand = z.infer<typeof taxBandSchema>;
export type StatePensionAgeRow = z.infer<typeof statePensionAgeRowSchema>;

import { z } from 'zod';

export const incomeBreakdownPhaseSchema = z.object({
  targetNetAnnual: z.number(),
  statePensionAnnual: z.number(),
  withdrawalAnnual: z.number(),
  incomeTaxAnnual: z.number(),
});
export type IncomeBreakdownPhase = z.infer<typeof incomeBreakdownPhaseSchema>;

export const scenarioStatusSchema = z.enum(['on_track', 'short', 'unreachable']);
export type ScenarioStatus = z.infer<typeof scenarioStatusSchema>;

export const scenarioSeriesSchema = z.object({
  ages: z.array(z.number()),
  projected: z.array(z.number()),
  required: z.array(z.number()).nullable(),
});
export type ScenarioSeries = z.infer<typeof scenarioSeriesSchema>;

export const scenarioResultSchema = z.object({
  id: z.enum(['cautious', 'central', 'optimistic']),
  nominalGrowth: z.number(),
  realReturn: z.number(),
  statePensionAge: z.number(),
  requiredPot: z.number(),
  projectedPotAtRetirement: z.number(),
  gapAtRetirement: z.number(),
  status: scenarioStatusSchema,
  extraTakeHomeMonthly: z.number().nullable(),
  extraIntoPotMonthly: z.number().nullable(),
  requiredOwnGrossAnnual: z.number().nullable(),
  depletionAge: z.number().nullable(),
  incomeBreakdown: z.object({
    phase1: incomeBreakdownPhaseSchema.optional(),
    phase2: incomeBreakdownPhaseSchema,
  }),
  series: scenarioSeriesSchema,
});
export type ScenarioResult = z.infer<typeof scenarioResultSchema>;

export const projectionResultSchema = z.object({
  currentAge: z.number(),
  takeHomeEstimateAnnual: z.number(),
  scenarios: z.array(scenarioResultSchema).length(3),
});
export type ProjectionResult = z.infer<typeof projectionResultSchema>;

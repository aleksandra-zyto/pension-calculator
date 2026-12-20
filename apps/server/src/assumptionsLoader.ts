import { readFileSync } from 'node:fs';
import { assumptionsConfigSchema, type AssumptionsConfig } from 'shared';

export function loadAssumptions(filePath: string): AssumptionsConfig {
  let raw: string;
  try {
    raw = readFileSync(filePath, 'utf-8');
  } catch (error) {
    throw new Error(`Assumptions config not found at ${filePath}: ${(error as Error).message}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Assumptions config at ${filePath} is not valid JSON: ${(error as Error).message}`);
  }

  const result = assumptionsConfigSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `Invalid assumptions config at ${filePath}: ${result.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ')}`,
    );
  }

  return result.data;
}

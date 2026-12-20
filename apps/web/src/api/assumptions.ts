import { assumptionsConfigSchema, type AssumptionsConfig } from 'shared';

export async function fetchAssumptions(): Promise<AssumptionsConfig> {
  const res = await fetch('/api/assumptions');
  if (!res.ok) {
    throw new Error(`Failed to load assumptions (HTTP ${res.status})`);
  }

  const raw: unknown = await res.json();
  const result = assumptionsConfigSchema.safeParse(raw);
  if (!result.success) {
    throw new Error('Assumptions response failed validation');
  }

  return result.data;
}

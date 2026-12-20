import { useCallback, useEffect, useState } from 'react';
import type { AssumptionsConfig } from 'shared';
import { fetchAssumptions } from '../api/assumptions.ts';

export type AssumptionsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: AssumptionsConfig };

export function useAssumptions(): AssumptionsState & { retry: () => void } {
  const [state, setState] = useState<AssumptionsState>({ status: 'loading' });

  const load = useCallback(() => {
    setState({ status: 'loading' });
    fetchAssumptions()
      .then((data) => setState({ status: 'ready', data }))
      .catch((error: unknown) =>
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Unknown error' }),
      );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, retry: load };
}

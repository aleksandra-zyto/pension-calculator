import { renderHook, waitFor } from '@testing-library/react';
import type { AssumptionsConfig } from 'shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as api from '../api/assumptions.ts';
import { useAssumptions } from './useAssumptions.ts';

const fixtureConfig = { version: 'test-1' } as unknown as AssumptionsConfig;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useAssumptions', () => {
  it('starts in the loading status', () => {
    vi.spyOn(api, 'fetchAssumptions').mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useAssumptions());
    expect(result.current.status).toBe('loading');
  });

  it('transitions to ready with the fetched data on success', async () => {
    vi.spyOn(api, 'fetchAssumptions').mockResolvedValue(fixtureConfig);
    const { result } = renderHook(() => useAssumptions());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.status === 'ready' && result.current.data).toEqual(fixtureConfig);
  });

  it('transitions to error with a message on failure', async () => {
    vi.spyOn(api, 'fetchAssumptions').mockRejectedValue(new Error('network down'));
    const { result } = renderHook(() => useAssumptions());
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.status === 'error' && result.current.message).toBe('network down');
  });

  it('retry re-fetches and can recover from an error', async () => {
    const spy = vi
      .spyOn(api, 'fetchAssumptions')
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(fixtureConfig);
    const { result } = renderHook(() => useAssumptions());
    await waitFor(() => expect(result.current.status).toBe('error'));

    result.current.retry();

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

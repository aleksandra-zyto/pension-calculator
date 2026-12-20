import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RawFormState } from './formTypes.ts';
import { loadFormState, saveFormState, STORAGE_KEY } from './formPersistence.ts';

function validRaw(overrides: Partial<RawFormState> = {}): RawFormState {
  return {
    dobDay: '15',
    dobMonth: '06',
    dobYear: '1980',
    region: 'rest_of_uk',
    salary: '40000',
    currentPot: '10000',
    ownContributionPercent: '5',
    employerFixedPercent: '3',
    employerMatchEnabled: true,
    employerMatchCapPercent: '5',
    employerMatchRatio: '1',
    retirementAge: '67',
    targetIncomeAmount: '25000',
    targetIncomePeriod: 'year',
    planEndAge: '95',
    earningsBasis: 'qualifying_earnings',
    inflation: '0.02',
    annualFee: '0.005',
    growthCautious: '0.02',
    growthCentral: '0.05',
    growthOptimistic: '0.08',
    ...overrides,
  };
}

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('loadFormState', () => {
  it('returns null when nothing is stored', () => {
    expect(loadFormState()).toBeNull();
  });

  it('round-trips a saved state', () => {
    const raw = validRaw({ salary: '55000' });
    saveFormState(raw);
    expect(loadFormState()).toEqual(raw);
  });

  it('ignores a stored payload with a mismatched version', () => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 999, data: validRaw() }));
    expect(loadFormState()).toBeNull();
  });

  it('ignores a stored payload with the wrong shape', () => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, data: { nonsense: true } }));
    expect(loadFormState()).toBeNull();
  });

  it('ignores a stored payload that is not valid JSON', () => {
    sessionStorage.setItem(STORAGE_KEY, '{not valid json');
    expect(loadFormState()).toBeNull();
  });

  it('returns null instead of throwing if sessionStorage.getItem throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked by browser privacy settings');
    });
    expect(loadFormState()).toBeNull();
  });
});

describe('saveFormState', () => {
  it('does not throw if sessionStorage.setItem throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });
    expect(() => saveFormState(validRaw())).not.toThrow();
  });
});

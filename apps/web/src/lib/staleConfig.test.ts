import { describe, expect, it } from 'vitest';
import { isConfigStale } from './staleConfig.ts';

describe('isConfigStale', () => {
  it('is not stale for a date within the valid tax year', () => {
    expect(isConfigStale({ validTo: '2027-04-05' }, '2026-12-20')).toBe(false);
  });

  it('is not stale exactly on the validTo boundary', () => {
    expect(isConfigStale({ validTo: '2027-04-05' }, '2027-04-05')).toBe(false);
  });

  it('is stale the day after validTo', () => {
    expect(isConfigStale({ validTo: '2027-04-05' }, '2027-04-06')).toBe(true);
  });

  it('is never stale when validTo is not set, since not every value has a fixed expiry', () => {
    expect(isConfigStale({ validTo: undefined }, '2099-01-01')).toBe(false);
  });
});

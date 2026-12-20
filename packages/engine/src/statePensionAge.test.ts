import { readFileSync } from 'node:fs';
import path from 'node:path';
import { assumptionsConfigSchema, type StatePensionAgeRow } from 'shared';
import { describe, expect, it } from 'vitest';
import { lookupStatePensionAge, statePensionAgeFractional } from './statePensionAge.ts';

const fixtureTable: StatePensionAgeRow[] = [
  { dobFrom: null, dobTo: '1960-04-05', years: 66, months: 0 },
  { dobFrom: '1960-04-06', dobTo: '1960-05-05', years: 66, months: 1 },
  { dobFrom: '1961-03-06', dobTo: '1977-04-05', years: 67, months: 0 },
  { dobFrom: '1978-04-06', dobTo: null, years: 68, months: 0 },
];

describe('lookupStatePensionAge', () => {
  it('finds the row for a DOB with no lower bound', () => {
    expect(lookupStatePensionAge('1950-01-01', fixtureTable)).toEqual({ years: 66, months: 0 });
  });

  it('finds the row for a DOB with no upper bound', () => {
    expect(lookupStatePensionAge('1990-01-01', fixtureTable)).toEqual({ years: 68, months: 0 });
  });

  it('is inclusive of the dobTo boundary', () => {
    expect(lookupStatePensionAge('1960-04-05', fixtureTable)).toEqual({ years: 66, months: 0 });
  });

  it('is inclusive of the dobFrom boundary, one day later gets the next cohort', () => {
    expect(lookupStatePensionAge('1960-04-06', fixtureTable)).toEqual({ years: 66, months: 1 });
  });

  it('throws when no row matches the DOB', () => {
    expect(() => lookupStatePensionAge('1960-06-01', fixtureTable)).toThrow();
  });
});

describe('statePensionAgeFractional', () => {
  it('converts years/months to a fractional age with no shift', () => {
    expect(statePensionAgeFractional('1990-01-01', fixtureTable, 0)).toBeCloseTo(68, 6);
  });

  it('applies the cautious scenario shift in months', () => {
    expect(statePensionAgeFractional('1990-01-01', fixtureTable, 12)).toBeCloseTo(69, 6);
  });
});

describe('lookupStatePensionAge against the real repo config', () => {
  const raw = JSON.parse(
    readFileSync(
      path.resolve(import.meta.dirname, '../../../config/assumptions.2026-27.json'),
      'utf-8',
    ),
  );
  const config = assumptionsConfigSchema.parse(raw);
  const table = config.statePensionAgeTable;

  it('is 66 for someone born on 5 April 1960', () => {
    expect(lookupStatePensionAge('1960-04-05', table)).toEqual({ years: 66, months: 0 });
  });

  it('is 66 years 1 month for someone born on 6 April 1960', () => {
    expect(lookupStatePensionAge('1960-04-06', table)).toEqual({ years: 66, months: 1 });
  });

  it('is 67 years 11 months for someone born on 5 March 1978', () => {
    expect(lookupStatePensionAge('1978-03-05', table)).toEqual({ years: 67, months: 11 });
  });

  it('is already 68 for someone born on 5 April 1978 (end of the phase-in)', () => {
    expect(lookupStatePensionAge('1978-04-05', table)).toEqual({ years: 68, months: 0 });
  });

  it('is 68 for someone born on 6 April 1978', () => {
    expect(lookupStatePensionAge('1978-04-06', table)).toEqual({ years: 68, months: 0 });
  });
});

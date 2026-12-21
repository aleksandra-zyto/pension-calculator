import type { AssumptionsConfig } from 'shared';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.ts';

const fixtureConfig: AssumptionsConfig = {
  version: 'test-1',
  validFrom: '2026-04-06',
  validTo: '2027-04-05',
  asOf: '2026-12-20',
  economics: {
    inflation: 0.02,
    annualFee: 0.005,
    defaultPlanEndAge: 95,
    minimumIncomeStandardGrossAnnual: 31500,
    scenarios: [
      { id: 'cautious', nominalGrowth: 0.02, statePensionAgeShiftMonths: 12 },
      { id: 'central', nominalGrowth: 0.05, statePensionAgeShiftMonths: 0 },
      { id: 'optimistic', nominalGrowth: 0.08, statePensionAgeShiftMonths: 0 },
    ],
  },
  pension: {
    statePensionWeekly: 241.3,
    weeksPerYear: 52,
    minimumRetirementAge: 57,
    maximumRetirementAge: 75,
    taxFreeFraction: 0.25,
    annualAllowance: 60000,
    lumpSumAllowanceWarnPot: 1073100,
    reliefRate: 0.2,
    autoEnrolment: { lowerLimit: 6240, upperLimit: 50270, trigger: 10000 },
  },
  tax: {
    personalAllowance: 12570,
    regions: {
      rest_of_uk: [
        { upTo: 50270, rate: 0.2 },
        { upTo: null, rate: 0.45 },
      ],
      scotland: [
        { upTo: 16537, rate: 0.19 },
        { upTo: null, rate: 0.48 },
      ],
    },
  },
  statePensionAgeTable: [{ dobFrom: null, dobTo: null, years: 66, months: 0 }],
  sources: [],
};

describe('createApp', () => {
  it('GET /health returns ok', async () => {
    const app = createApp(fixtureConfig);
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/assumptions returns the validated config', async () => {
    const app = createApp(fixtureConfig);
    const res = await request(app).get('/api/assumptions');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(fixtureConfig);
  });

  it('GET /api/assumptions sets an ETag header', async () => {
    const app = createApp(fixtureConfig);
    const res = await request(app).get('/api/assumptions');
    expect(res.headers.etag).toBeTruthy();
  });

  it('GET /api/assumptions sets a Cache-Control header', async () => {
    const app = createApp(fixtureConfig);
    const res = await request(app).get('/api/assumptions');
    expect(res.headers['cache-control']).toMatch(/max-age/);
  });
});

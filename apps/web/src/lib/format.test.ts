import { describe, expect, it } from 'vitest';
import {
  formatExtraToSave,
  formatGapAtRetirement,
  formatPercent,
  formatPotLastsTo,
  formatPounds,
  formatPoundsExact,
  formatScenarioDescriptor,
  formatUkDate,
  statusLabel,
} from './format.ts';

describe('formatPounds', () => {
  it('rounds to the nearest pound and adds thousands separators', () => {
    expect(formatPounds(48000.4)).toBe('£48,000');
    expect(formatPounds(1234.6)).toBe('£1,235');
  });

  it('formats zero', () => {
    expect(formatPounds(0)).toBe('£0');
  });
});

describe('formatGapAtRetirement', () => {
  it('describes a positive gap as short', () => {
    expect(formatGapAtRetirement(48000)).toBe('£48,000 short');
  });

  it('describes a negative gap as ahead, using the absolute value', () => {
    expect(formatGapAtRetirement(-12000)).toBe('£12,000 ahead');
  });

  it('describes a zero gap as ahead by £0', () => {
    expect(formatGapAtRetirement(0)).toBe('£0 ahead');
  });
});

describe('formatExtraToSave', () => {
  it('says nothing needed when on track', () => {
    expect(formatExtraToSave('on_track', 0, 0)).toBe('Nothing needed');
  });

  it('describes the take-home cost and the amount reaching the pot when short', () => {
    expect(formatExtraToSave('short', 85.4, 106.2)).toBe(
      'About £85 a month less in your pay (£106 reaches your pot)',
    );
  });

  it('suggests levers when unreachable, without showing a figure', () => {
    expect(formatExtraToSave('unreachable', null, null)).toBe(
      'Not reachable by saving alone. Consider retiring later or lowering your target income.',
    );
  });
});

describe('formatPotLastsTo', () => {
  it('floors a depletion age to a whole year, never overstating how long the pot lasts', () => {
    expect(formatPotLastsTo(78.95, 95)).toBe('78');
  });

  it('shows the plan-end age with a plus sign when the pot never depletes', () => {
    expect(formatPotLastsTo(null, 95)).toBe('95+');
  });
});

describe('formatScenarioDescriptor', () => {
  it('shows just the growth rate when the State Pension age matches the central scenario', () => {
    expect(formatScenarioDescriptor(0.05, 67, 67)).toBe('5% growth');
  });

  it('adds the State Pension age shift when it differs from the central scenario', () => {
    expect(formatScenarioDescriptor(0.02, 68, 67)).toBe('2% growth, State Pension age +12 months');
  });

  it('formats a fractional growth rate without a trailing .0', () => {
    expect(formatScenarioDescriptor(0.025, 67, 67)).toBe('2.5% growth');
  });
});

describe('statusLabel', () => {
  it('never relies on icon alone - every status has visible text', () => {
    expect(statusLabel('on_track').text).toBe('On track');
    expect(statusLabel('short').text).toBe('Short');
    expect(statusLabel('unreachable').text).toBe('Not reachable by saving alone');
  });

  it('gives each status a distinct icon', () => {
    const icons = new Set([
      statusLabel('on_track').icon,
      statusLabel('short').icon,
      statusLabel('unreachable').icon,
    ]);
    expect(icons.size).toBe(3);
  });
});

describe('formatPercent', () => {
  it('formats a round percentage without a trailing .0', () => {
    expect(formatPercent(0.05)).toBe('5%');
  });

  it('keeps one decimal place for a fractional percentage', () => {
    expect(formatPercent(0.025)).toBe('2.5%');
  });
});

describe('formatUkDate', () => {
  it('formats an ISO date as a UK-style long date', () => {
    expect(formatUkDate('2026-12-20')).toBe('20 December 2026');
  });
});

describe('formatPoundsExact', () => {
  it('keeps exact pence with a £ sign', () => {
    expect(formatPoundsExact(241.3)).toBe('£241.30');
  });

  it('formats a whole pound amount with .00', () => {
    expect(formatPoundsExact(100)).toBe('£100.00');
  });
});

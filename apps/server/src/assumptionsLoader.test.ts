import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadAssumptions } from './assumptionsLoader.ts';

const REAL_CONFIG_PATH = path.resolve(
  import.meta.dirname,
  '../../../config/assumptions.2026-27.json',
);

function withTempFile(contents: string, fn: (filePath: string) => void) {
  const dir = mkdtempSync(path.join(tmpdir(), 'assumptions-test-'));
  const filePath = path.join(dir, 'assumptions.json');
  writeFileSync(filePath, contents);
  try {
    fn(filePath);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('loadAssumptions', () => {
  it('loads and validates the real repo config file', () => {
    const config = loadAssumptions(REAL_CONFIG_PATH);
    expect(config.version).toBe('2026-27.1');
    expect(config.economics.scenarios).toHaveLength(3);
  });

  it('throws a descriptive error when the file does not exist', () => {
    expect(() => loadAssumptions('/nonexistent/assumptions.json')).toThrow(/not found|ENOENT/i);
  });

  it('throws a descriptive error when the file is not valid JSON', () => {
    withTempFile('{ not valid json', (filePath) => {
      expect(() => loadAssumptions(filePath)).toThrow(/json/i);
    });
  });

  it('throws a descriptive error when the config fails schema validation', () => {
    withTempFile(JSON.stringify({ version: '1' }), (filePath) => {
      expect(() => loadAssumptions(filePath)).toThrow(/invalid assumptions config/i);
    });
  });
});

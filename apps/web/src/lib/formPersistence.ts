import { rawFormStateSchema, type RawFormState } from './formTypes.ts';

export const STORAGE_KEY = 'rc.inputs.v1';
const STORAGE_VERSION = 1;

export function saveFormState(raw: RawFormState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, data: raw }));
  } catch {
    // sessionStorage may be unavailable (private browsing, quota exceeded, etc).
    // Losing persistence is acceptable; the form still works for this session.
  }
}

export function loadFormState(): RawFormState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('version' in parsed) ||
      !('data' in parsed) ||
      parsed.version !== STORAGE_VERSION
    ) {
      return null;
    }
    const result = rawFormStateSchema.safeParse((parsed as { data: unknown }).data);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

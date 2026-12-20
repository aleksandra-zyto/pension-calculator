export function fieldDescribedBy(
  id: string,
  opts: { hasHint?: boolean; hasError?: boolean; hasWarning?: boolean },
): string | undefined {
  const parts: string[] = [];
  if (opts.hasHint) parts.push(`${id}-hint`);
  if (opts.hasError) parts.push(`${id}-error`);
  if (opts.hasWarning) parts.push(`${id}-warning`);
  return parts.length ? parts.join(' ') : undefined;
}

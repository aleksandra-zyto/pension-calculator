export function isConfigStale(config: { validTo?: string }, today: string): boolean {
  return config.validTo !== undefined && today > config.validTo;
}

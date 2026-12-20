export function FieldMessages({ id, hint, error, warning }: { id: string; hint?: string; error?: string; warning?: string }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="error">
          {error}
        </p>
      )}
      {warning && (
        <p id={`${id}-warning`} className="warning">
          {warning}
        </p>
      )}
    </>
  );
}

import type { InputHTMLAttributes } from 'react';
import { fieldDescribedBy } from '../lib/fieldDescribedBy.ts';
import { FieldMessages } from './FieldMessages.tsx';

interface NumberFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'onChange' | 'value'> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  warning?: string;
  value: string;
  onValueChange: (value: string) => void;
  onBlur: () => void;
}

export function NumberField({ id, label, hint, error, warning, value, onValueChange, onBlur, ...rest }: NumberFieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <FieldMessages id={id} hint={hint} error={error} warning={warning} />
      <input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onBlur={onBlur}
        aria-describedby={fieldDescribedBy(id, { hasHint: !!hint, hasError: !!error, hasWarning: !!warning })}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
    </div>
  );
}

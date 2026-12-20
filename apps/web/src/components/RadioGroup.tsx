import { fieldDescribedBy } from '../lib/fieldDescribedBy.ts';
import { FieldMessages } from './FieldMessages.tsx';

export function RadioGroup({
  legend,
  name,
  hint,
  error,
  options,
  value,
  onValueChange,
  onBlur,
}: {
  legend: string;
  name: string;
  hint?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onValueChange: (value: string) => void;
  onBlur: () => void;
}) {
  return (
    <fieldset className="field">
      <legend>{legend}</legend>
      <FieldMessages id={name} hint={hint} error={error} />
      <div
        role="radiogroup"
        aria-describedby={fieldDescribedBy(name, { hasHint: !!hint, hasError: !!error })}
      >
        {options.map((option) => (
          <label key={option.value} className="radio-option">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onValueChange(option.value)}
              onBlur={onBlur}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

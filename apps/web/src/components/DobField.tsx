import { fieldDescribedBy } from '../lib/fieldDescribedBy.ts';
import { FieldMessages } from './FieldMessages.tsx';

export function DobField({
  day,
  month,
  year,
  error,
  onChangeDay,
  onChangeMonth,
  onChangeYear,
  onBlur,
}: {
  day: string;
  month: string;
  year: string;
  error?: string;
  onChangeDay: (value: string) => void;
  onChangeMonth: (value: string) => void;
  onChangeYear: (value: string) => void;
  onBlur: () => void;
}) {
  const hint = 'For example, 15 06 1980.';
  const describedBy = fieldDescribedBy('dob', { hasHint: true, hasError: !!error });

  return (
    <fieldset className="field">
      <legend>Date of birth</legend>
      <FieldMessages id="dob" hint={hint} error={error} />
      <div className="dob-inputs">
        <div>
          <label htmlFor="dob-day">Day</label>
          <input
            id="dob-day"
            type="number"
            inputMode="numeric"
            value={day}
            onChange={(e) => onChangeDay(e.target.value)}
            onBlur={onBlur}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
          />
        </div>
        <div>
          <label htmlFor="dob-month">Month</label>
          <input
            id="dob-month"
            type="number"
            inputMode="numeric"
            value={month}
            onChange={(e) => onChangeMonth(e.target.value)}
            onBlur={onBlur}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
          />
        </div>
        <div>
          <label htmlFor="dob-year">Year</label>
          <input
            id="dob-year"
            type="number"
            inputMode="numeric"
            value={year}
            onChange={(e) => onChangeYear(e.target.value)}
            onBlur={onBlur}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
          />
        </div>
      </div>
    </fieldset>
  );
}

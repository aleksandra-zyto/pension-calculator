import { formatPounds } from '../lib/format.ts';

export function ContributionSlider({
  percent,
  onChange,
  onCommit,
  max,
  grossMonthly,
  takeHomeMonthly,
}: {
  percent: number;
  onChange: (percent: number) => void;
  onCommit: () => void;
  max: number;
  grossMonthly: number;
  takeHomeMonthly: number;
}) {
  return (
    <div className="field">
      <label htmlFor="contribution-slider">
        Try a different contribution: about {formatPounds(takeHomeMonthly)} a month from your take-home pay
      </label>
      <p className="hint">
        {percent.toFixed(1)}% of your qualifying earnings ({formatPounds(grossMonthly)} a month into your pot,
        before tax relief).
      </p>
      <input
        id="contribution-slider"
        type="range"
        min={0}
        max={max}
        step={0.5}
        value={percent}
        onChange={(e) => onChange(Number(e.target.value))}
        onMouseUp={onCommit}
        onTouchEnd={onCommit}
        onBlur={onCommit}
        onKeyUp={onCommit}
        aria-valuetext={`${percent.toFixed(1)} percent, about ${formatPounds(takeHomeMonthly)} a month from your take-home pay`}
      />
    </div>
  );
}

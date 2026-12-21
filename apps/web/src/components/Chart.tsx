import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ScenarioSeries, ScenarioStatus } from 'shared';
import { formatGapAtRetirement, formatPounds } from '../lib/format.ts';

interface ChartRow {
  age: number;
  projected: number;
  required: number | null;
  gapBase: number;
  gapBand: number;
}

interface AxisViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Recharts' built-in YAxis label centers on its own measured box, which in
// practice lands well below the true vertical centre of the plotted area.
// Centering manually on the viewBox it hands us avoids that drift.
function YAxisTitle({ viewBox }: { viewBox?: AxisViewBox }) {
  if (!viewBox) {
    return null;
  }
  const cx = viewBox.x + 2;
  const cy = viewBox.y + viewBox.height / 2;
  return (
    <text
      x={cx}
      y={cy}
      textAnchor="middle"
      transform={`rotate(-90, ${cx}, ${cy})`}
      fill="var(--color-text-muted)"
      fontSize="0.8125rem"
    >
      Pot value (today's money)
    </text>
  );
}

function buildChartData(series: ScenarioSeries): ChartRow[] {
  return series.ages.map((age, i) => {
    // Clipped at zero for display: a depleted pot can't actually go
    // negative, and the depletion-age marker already shows when it runs out.
    const projected = Math.max(0, series.projected[i]);
    const required = series.required ? Math.max(0, series.required[i]) : null;
    const gapBase = required === null ? projected : Math.min(projected, required);
    const gapBand = required === null ? 0 : Math.abs(projected - required);
    return { age, projected, required, gapBase, gapBand };
  });
}

export function Chart({
  series,
  retirementAge,
  statePensionAge,
  depletionAge,
  planEndAge,
  gapAtRetirement,
  status,
}: {
  series: ScenarioSeries;
  retirementAge: number;
  statePensionAge: number;
  depletionAge: number | null;
  planEndAge: number;
  gapAtRetirement: number;
  status: ScenarioStatus;
}) {
  const data = buildChartData(series);
  const roundedStatePensionAge = Math.round(statePensionAge);
  const roundedDepletionAge = depletionAge === null ? null : Math.floor(depletionAge);

  return (
    <div className="card chart-card">
      {status === 'unreachable' && (
        <p>This scenario isn't reachable by saving alone, so there's no required line to show.</p>
      )}
      <ResponsiveContainer width="100%" height={372}>
        <ComposedChart data={data} margin={{ top: 12, right: 16, bottom: 28, left: 36 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="age"
            interval={4}
            tickLine={false}
            axisLine={false}
            tickMargin={12}
            label={{ value: 'Age', position: 'insideBottom', offset: -14 }}
          />
          <YAxis
            tickFormatter={(value: number) => formatPounds(value)}
            width={96}
            tickLine={false}
            axisLine={false}
            tickMargin={12}
            label={YAxisTitle}
          />
          <Tooltip
            formatter={(value) => formatPounds(Number(value))}
            labelFormatter={(age) => `Age ${age}`}
          />
          <Legend wrapperStyle={{ paddingTop: 20 }} />

          <Area
            dataKey="gapBase"
            stackId="gap"
            stroke="none"
            fill="transparent"
            legendType="none"
            isAnimationActive={false}
          />
          <Area
            dataKey="gapBand"
            stackId="gap"
            stroke="none"
            fill="var(--color-primary)"
            fillOpacity={0.08}
            legendType="none"
            isAnimationActive={false}
            name="Gap between projected and required"
          />

          <Line
            type="monotone"
            dataKey="projected"
            name="Projected (your current contribution)"
            stroke="var(--color-primary)"
            strokeWidth={2.5}
            dot={false}
            isAnimationActive={false}
          />
          {series.required && (
            <Line
              type="monotone"
              dataKey="required"
              name="Required (to meet your target)"
              stroke="var(--color-warning)"
              strokeWidth={2}
              strokeDasharray="7 5"
              dot={false}
              isAnimationActive={false}
            />
          )}

          <ReferenceLine x={retirementAge} className="chart-marker chart-marker--primary" strokeDasharray="3 3" />
          <ReferenceLine x={roundedStatePensionAge} className="chart-marker" strokeDasharray="3 3" />
          {roundedDepletionAge !== null && (
            <ReferenceLine x={roundedDepletionAge} className="chart-marker chart-marker--warning" strokeDasharray="3 3" />
          )}
          <ReferenceLine x={planEndAge} className="chart-marker" strokeDasharray="3 3" />
        </ComposedChart>
      </ResponsiveContainer>

      <ul className="chart-markers-legend">
        <li>
          <strong>Retire at {retirementAge}</strong> — {formatGapAtRetirement(gapAtRetirement)} at that point
        </li>
        <li>State Pension age: {roundedStatePensionAge}</li>
        {roundedDepletionAge !== null && <li>Pot runs out at age {roundedDepletionAge}</li>}
        <li>Plan ends at age {planEndAge}</li>
      </ul>
    </div>
  );
}

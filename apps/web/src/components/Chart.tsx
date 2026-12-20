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
    <div>
      {status === 'unreachable' && (
        <p>This scenario isn't reachable by saving alone, so there's no required line to show.</p>
      )}
      <ResponsiveContainer width="100%" height={380}>
        <ComposedChart data={data} margin={{ top: 20, right: 20, bottom: 10, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="age" label={{ value: 'Age', position: 'insideBottom', offset: -5 }} />
          <YAxis
            tickFormatter={(value: number) => formatPounds(value)}
            width={90}
            label={{ value: "Pot value (today's money)", angle: -90, position: 'left', offset: 10 }}
          />
          <Tooltip
            formatter={(value) => formatPounds(Number(value))}
            labelFormatter={(age) => `Age ${age}`}
          />
          <Legend />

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
            fill="currentColor"
            fillOpacity={0.12}
            legendType="none"
            isAnimationActive={false}
            name="Gap between projected and required"
          />

          <Line
            type="monotone"
            dataKey="projected"
            name="Projected (your current contribution)"
            stroke="#1d4ed8"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
          {series.required && (
            <Line
              type="monotone"
              dataKey="required"
              name="Required (to meet your target)"
              stroke="#b91c1c"
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={false}
            />
          )}

          <ReferenceLine
            x={retirementAge}
            stroke="#555"
            strokeDasharray="2 2"
            label={{ value: `Retire (${formatGapAtRetirement(gapAtRetirement)})`, position: 'top' }}
          />
          <ReferenceLine
            x={roundedStatePensionAge}
            stroke="#777"
            strokeDasharray="2 2"
            label={{ value: 'State Pension age', position: 'insideTopRight' }}
          />
          {roundedDepletionAge !== null && (
            <ReferenceLine
              x={roundedDepletionAge}
              stroke="#b91c1c"
              strokeDasharray="4 2"
              label={{ value: 'Pot runs out', position: 'insideTopRight' }}
            />
          )}
          <ReferenceLine
            x={planEndAge}
            stroke="#999"
            strokeDasharray="2 2"
            label={{ value: 'Plan ends', position: 'insideTopRight' }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

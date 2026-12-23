import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { daysBetween, formatDay } from '../data/dates';
import type { Weight } from '../data/types';
import { ChartFrame, ChartNote } from './ChartFrame';

/** Weights over time. Touch it to read each one. The list under it has the same numbers. */
export function WeightChart({ weights }: { weights: readonly Weight[] }) {
  const first = weights[0];
  const last = weights.at(-1);
  if (!first || !last || weights.length < 2) return null;

  // Days since the first weight, so a skipped week leaves a wider gap.
  const points = weights.map(({ date, kg }) => ({ date, kg, day: daysBetween(first.date, date) }));

  // Whole kilos, at least 2 apart, so small changes do not look dramatic.
  const values = weights.map(({ kg }) => kg);
  const low = Math.floor(Math.min(...values));
  const high = Math.max(Math.ceil(Math.max(...values)), low + 2);

  return (
    <ChartFrame
      description={`Weight from ${first.kg.toFixed(1)} kg on ${formatDay(first.date)} to ${last.kg.toFixed(1)} kg on ${formatDay(last.date)}`}
    >
      <ResponsiveContainer width="100%" height={192}>
        <AreaChart data={points} margin={{ top: 16, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
          <XAxis
            dataKey="day"
            type="number"
            domain={['dataMin', 'dataMax']}
            ticks={[0, daysBetween(first.date, last.date)]}
            interval={0}
            tickFormatter={(day: number) => formatDay(points.find((point) => point.day === day)?.date ?? first.date)}
            tickLine={false}
            axisLine={false}
            padding={{ left: 16, right: 32 }}
          />
          <YAxis domain={[low, high]} ticks={[low, high]} width={32} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ stroke: 'var(--border-default)' }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload[0]?.payload as (typeof points)[number] | undefined;
              return active && point ? <ChartNote>{`${point.kg.toFixed(1)} kg, ${formatDay(point.date)}`}</ChartNote> : null;
            }}
          />
          <Area
            dataKey="kg"
            type="linear"
            fill="var(--accent-lighter)"
            fillOpacity={1}
            stroke="var(--primary)"
            strokeWidth={2}
            dot={{ r: 5, fill: 'var(--accent)', fillOpacity: 1, stroke: 'var(--primary)', strokeWidth: 2 }}
            activeDot={{ r: 7, fill: 'var(--accent)', stroke: 'var(--primary)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

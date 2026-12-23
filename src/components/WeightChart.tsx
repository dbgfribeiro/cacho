import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import { daysBetween } from '../data/dates';
import type { Weight } from '../data/types';
import { formatDay, kilos } from '../i18n/text';
import { ChartFrame, ChartNote } from './ChartFrame';

/** Weights over time, on the cover. Slide a finger over it to read each one. `AllWeights` has the same numbers. */
export function WeightChart({ weights }: { weights: readonly Weight[] }) {
  const { t } = useTranslation();
  const first = weights[0];
  const last = weights.at(-1);
  if (!first || !last || weights.length < 2) return null;

  // Days since the first weight, so a skipped week leaves a wider gap.
  const points = weights.map(({ date, kg }) => ({ date, kg, day: daysBetween(first.date, date) }));

  // Whole kilos, at least 2 apart, so small changes do not look dramatic.
  const values = weights.map(({ kg }) => kg);
  const low = Math.floor(Math.min(...values));
  const high = Math.max(Math.ceil(Math.max(...values)), low + 2);
  const middle = (low + high) / 2;
  const ticks = Number.isInteger(middle) ? [low, middle, high] : [low, high];

  return (
    <ChartFrame
      onAccent
      description={t('progress.chart', {
        firstKg: kilos(first.kg),
        firstDate: formatDay(first.date),
        lastKg: kilos(last.kg),
        lastDate: formatDay(last.date),
      })}
    >
      <ResponsiveContainer width="100%" height={208}>
        <AreaChart data={points} margin={{ top: 40, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--text-on-cover)" strokeOpacity={0.2} />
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
          <YAxis domain={[low, high]} ticks={ticks} width={32} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ stroke: 'var(--text-on-cover)', strokeDasharray: '2 4' }}
            position={{ y: 0 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload[0]?.payload as (typeof points)[number] | undefined;
              return active && point ? <ChartNote>{t('progress.chartPoint', { kg: kilos(point.kg), date: formatDay(point.date) })}</ChartNote> : null;
            }}
          />
          <Area
            dataKey="kg"
            type="linear"
            fill="var(--track-on-cover)"
            fillOpacity={0.6}
            stroke="var(--primary)"
            strokeWidth={3}
            dot={{ r: 4, fill: 'var(--primary)', fillOpacity: 1, strokeWidth: 0 }}
            activeDot={{ r: 8, fill: 'var(--cover)', stroke: 'var(--primary)', strokeWidth: 3 }}
            animationDuration={500}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

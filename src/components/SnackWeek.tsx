import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { weekdayName } from '../data/dates';
import type { PastDay } from '../data/types';
import { ChartFrame, ChartNote } from './ChartFrame';

/** One bar a day, on yellow. The pale part is what was planned, the dark part is what was eaten. */
export function SnackWeek({ days, today }: { days: readonly PastDay[]; today: string }) {
  const most = Math.max(1, ...days.map(({ planned }) => planned));
  const points = days.map(({ date, eaten, planned }) => {
    const name = weekdayName(date);
    return { name, short: name.slice(0, 3), eaten, planned, track: planned || most, count: date > today ? '' : String(eaten) };
  });
  const soFar = points.filter(({ count }) => count !== '');

  return (
    <ChartFrame onAccent description={soFar.map(({ name, eaten, planned }) => `${name}: ${String(eaten)} of ${String(planned)}`).join(', ')}>
      <ResponsiveContainer width="100%" height={144}>
        <BarChart data={points} margin={{ top: 24, right: 0, bottom: 0, left: 0 }} barSize={32}>
          <XAxis dataKey="short" interval={0} tickLine={false} axisLine={false} />
          {/* A second, hidden axis lets the two bars of a day sit on top of each other. */}
          <XAxis dataKey="short" xAxisId="track" hide />
          <YAxis hide domain={[0, most]} />
          <Tooltip
            cursor={false}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload[0]?.payload as (typeof points)[number] | undefined;
              return active && point?.count ? <ChartNote>{`${point.name}: ${point.count} of ${String(point.planned)}`}</ChartNote> : null;
            }}
          />
          <Bar dataKey="track" xAxisId="track" fill="var(--track-on-accent)" radius={8} isAnimationActive={false}>
            <LabelList dataKey="count" position="top" />
          </Bar>
          <Bar dataKey="eaten" fill="var(--primary)" radius={8} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

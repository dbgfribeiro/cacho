import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { weekdayShort } from '../i18n/text';
import { ChartFrame, ChartNote } from './ChartFrame';

export interface ChartDay {
  date: string;
  /** Leave it out for days without a number. */
  value?: number;
  goal: number;
  /** Above the bar, such as "2". */
  label: string;
  /** The whole sentence, such as "Tuesday: 2 of 2". */
  text: string;
}

/** One bar a day, from Monday to Sunday. The pale part is the goal. */
export function WeekChart({ days }: { days: readonly ChartDay[] }) {
  const most = Math.max(1, ...days.map(({ value = 0, goal }) => Math.max(value, goal)));
  const points = days.map((day) => ({ ...day, short: weekdayShort(day.date), track: day.goal || most, count: day.value === undefined ? '' : day.label }));

  return (
    <ChartFrame description={days.filter(({ value }) => value !== undefined).map(({ text }) => text).join(', ')}>
      <ResponsiveContainer width="100%" height={176}>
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
              return active && point?.count ? <ChartNote>{point.text}</ChartNote> : null;
            }}
          />
          <Bar dataKey="track" xAxisId="track" fill="var(--primary-soft)" radius={8} isAnimationActive={false} />
          <Bar dataKey="value" fill="var(--primary)" radius={8} animationDuration={400}>
            <LabelList dataKey="count" position="top" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

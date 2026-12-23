import { Bar, BarChart, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import type { Area } from '../data/types';
import { ChartFrame } from './ChartFrame';

const ROW = 40;

/** Days since each area was trained. The ones that have waited longest stand out. */
export function AreaBars({ areas }: { areas: readonly { area: Area; days: number }[] }) {
  const { t } = useTranslation();
  const points = areas.map(({ area, days }) => ({
    name: area.name,
    days,
    // Recharts reads the colour of each bar from here.
    fill: days === areas[0]?.days ? 'var(--primary)' : 'var(--primary-soft-pressed)',
  }));
  return (
    <ChartFrame description={points.map(({ name, days }) => `${name}: ${t('progress.days', { count: days })}`).join(', ')}>
      <ResponsiveContainer width="100%" height={points.length * ROW}>
        <BarChart data={points} layout="vertical" margin={{ top: 0, right: 32, bottom: 0, left: 0 }} barSize={16}>
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis type="category" dataKey="name" width={96} tickLine={false} axisLine={false} interval={0} />
          <Bar dataKey="days" radius={4} minPointSize={4} animationDuration={400}>
            <LabelList dataKey="days" position="right" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

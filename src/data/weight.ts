import { daysBetween } from './dates';
import type { AppData, Weight } from './types';

/** How far back it looks. */
const WINDOW = 28;
/** Less than this says nothing, because weight goes up and down from day to day. */
const LEAST_WEIGHTS = 3;
const LEAST_DAYS = 14;
/** The last weight has to be recent. */
const FRESH = 10;
/** In kilos a week. Anything slower counts as the same. */
const GOING_UP = 0.1;
/** The part of the body weight lost in the window that is worth a word. */
const GOING_DOWN = 0.015;
/** After an answer, there has to be time for a change to show. */
const QUIET = 21;

/** Kilos a day, from the straight line that is closest to all the weights. One odd weight then matters less. */
function slope(weights: readonly Weight[], today: string) {
  const points = weights.map(({ date, kg }) => ({ x: -daysBetween(date, today), kg }));
  const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const [x, kg] = [mean(points.map((point) => point.x)), mean(points.map((point) => point.kg))];
  const spread = points.reduce((sum, point) => sum + (point.x - x) ** 2, 0);
  return points.reduce((sum, point) => sum + (point.x - x) * (point.kg - kg), 0) / spread;
}

/** Whether the weight stayed the same or went down in the last weeks. Nothing when it goes up, when there are too few weights, or once the goal is reached. */
export function weightTrend({ weights, settings }: Pick<AppData, 'weights' | 'settings'>, today: string): 'steady' | 'down' | undefined {
  const recent = weights.filter(({ date }) => date <= today && daysBetween(date, today) <= WINDOW);
  const [first, last] = [recent[0], recent.at(-1)];
  if (!first || !last || recent.length < LEAST_WEIGHTS || daysBetween(last.date, today) > FRESH) return undefined;
  const days = daysBetween(first.date, last.date);
  if (days < LEAST_DAYS || (settings.weightGoal !== undefined && last.kg >= settings.weightGoal)) return undefined;
  const perDay = slope(recent, today);
  if (perDay * days <= -GOING_DOWN * first.kg) return 'down';
  return perDay * 7 < GOING_UP ? 'steady' : undefined;
}

export type WeightAdvice = 'more' | 'night' | 'help' | 'down';

/** What to say about the weight now, one step at a time: bigger snacks, then one more, then someone who can help. */
export function weightAdvice(data: Pick<AppData, 'weights' | 'settings' | 'snacks'>, today: string): WeightAdvice | undefined {
  const about = weightTrend(data, today);
  const { weightTip, alwaysBoost } = data.settings;
  if (!about || (weightTip?.about === about && daysBetween(weightTip.date, today) < QUIET)) return undefined;
  if (about === 'down') return 'down';
  if (!alwaysBoost) return 'more';
  return data.snacks.some(({ id }) => id === 'night') ? 'help' : 'night';
}

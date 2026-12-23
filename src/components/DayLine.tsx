import { Banana, Check, Utensils } from 'lucide-react';
import { VisuallyHidden } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { foodIcon } from '../data/foodIcons';
import { dueTime, nextSnack } from '../data/rules';
import type { AppData, Food } from '../data/types';
import { Badge } from './Badge';
import styles from './DayLine.module.scss';

/** The day from left to right. Lunch and dinner are only there to show where the snacks fit. */
export function DayLine({ snacks, mainMeals, food }: Pick<AppData, 'snacks' | 'mainMeals'> & {
  /** The first food of the next snack, for its picture. */
  food?: Pick<Food, 'name' | 'icon'>;
}) {
  const { t } = useTranslation();
  const next = nextSnack({ snacks, mainMeals });
  const stops = [
    ...snacks.map((snack) => ({ time: dueTime(snack, mainMeals), name: snack.name, snack })),
    { time: mainMeals.lunch, name: t('today.lunch'), snack: undefined },
    { time: mainMeals.dinner, name: t('today.dinner'), snack: undefined },
  ].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <ol className={styles.line}>
      {stops.map(({ time, name, snack }) => (
        <li key={name} className={snack ? undefined : styles.meal}>
          {snack ? (
            <Badge
              large
              icon={snack.eaten ? Check : snack === next && food ? foodIcon(food) : Banana}
              tone={snack.eaten ? 'done' : snack === next ? 'strong' : 'soft'}
            />
          ) : (
            <Badge large icon={Utensils} tone="quiet" />
          )}
          <time>{time}</time>
          <small>
            {snack ? (
              <>
                <VisuallyHidden.Root>{name}, </VisuallyHidden.Root>
                {snack.eaten ? t('today.eaten') : snack.movedTo ? t('today.moved') : <span aria-hidden>{t('today.snack')}</span>}
              </>
            ) : (
              name
            )}
          </small>
        </li>
      ))}
    </ol>
  );
}

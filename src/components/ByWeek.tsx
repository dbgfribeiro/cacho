import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { addDays, weekOf } from '../data/dates';
import { formatWeek } from '../i18n/text';
import styles from './ByWeek.module.scss';
import { IconButton } from './IconButton';

interface ByWeekProps {
  today: string;
  /** The first day with something to show. */
  since: string;
  /** Draws the week that holds `day`. */
  children: (day: string) => ReactNode;
}

/** Shows one week, with arrows to the ones before and after. */
export function ByWeek({ today, since, children }: ByWeekProps) {
  const { t } = useTranslation();
  const [day, setDay] = useState(today);
  const week = weekOf(day);
  const [monday = day] = week;
  return (
    <>
      <div className={styles.bar}>
        <IconButton
          icon={ChevronLeft}
          label={t('progress.earlierWeek')}
          disabled={since >= monday}
          onClick={() => {
            setDay(addDays(day, -7));
          }}
        />
        <p aria-live="polite">{week.includes(today) ? t('progress.thisWeek') : formatWeek(week)}</p>
        <IconButton
          icon={ChevronRight}
          label={t('progress.laterWeek')}
          disabled={week.includes(today)}
          onClick={() => {
            setDay(addDays(day, 7));
          }}
        />
      </div>
      {children(day)}
    </>
  );
}

import { Dumbbell, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toDay, weekOf } from '../data/dates';
import { workoutsInWeek } from '../data/rules';
import { weekdayName, weekdayShort } from '../i18n/text';
import { newId, useAppState } from '../state/appState';
import { LogWorkout } from './LogWorkout';
import { Sheet } from './Sheet';
import { Widget } from './Widget';
import styles from './WorkoutWidget.module.scss';

/** Monday to Sunday. Today is the only day that can be tapped. */
export function WorkoutWidget() {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const [logging, setLogging] = useState(false);
  const today = toDay(new Date());
  const workouts = workoutsInWeek(data.workouts, today);

  return (
    <Widget title={t('workouts.title')} status={t('workouts.status', { done: workouts.length, goal: data.settings.workoutGoal })}>
      <ol className={styles.week}>
        {weekOf(today).map((date) => {
          const trained = workouts.some((workout) => workout.date === date);
          const day = weekdayName(date);
          return (
            <li key={date}>
              {date === today ? (
                <button
                  type="button"
                  className={[styles.day, trained ? styles.trained : styles.today].join(' ')}
                  aria-label={trained ? t('workouts.logAnother') : t('workouts.logToday')}
                  onClick={() => {
                    setLogging(true);
                  }}
                >
                  {trained ? <Dumbbell size={20} aria-hidden /> : <Plus size={20} aria-hidden />}
                </button>
              ) : (
                <span
                  className={[styles.day, trained && styles.trained].filter(Boolean).join(' ')}
                  role="img"
                  aria-label={trained ? t('workouts.trainedOn', { day }) : t('workouts.noneOn', { day })}
                >
                  {trained && <Dumbbell size={20} aria-hidden />}
                </span>
              )}
              <small aria-hidden className={date === today ? styles.now : undefined}>
                {weekdayShort(date)}
              </small>
            </li>
          );
        })}
      </ol>
      <Sheet title={t('workouts.question')} open={logging} onOpenChange={setLogging}>
        <LogWorkout
          onLog={(time, areas) => {
            dispatch({ type: 'logWorkout', workout: { id: newId(), date: today, time, areas } });
            setLogging(false);
            notify(t('workouts.logged'));
          }}
        />
      </Sheet>
    </Widget>
  );
}

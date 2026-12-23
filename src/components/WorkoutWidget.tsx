import { Dumbbell, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toDay, weekOf } from '../data/dates';
import { workoutsInWeek } from '../data/rules';
import { weekdayName, weekdayShort } from '../i18n/text';
import { useAppState } from '../state/appState';
import { LogWorkoutSheet } from './LogWorkout';
import { Widget } from './Widget';
import styles from './WorkoutWidget.module.scss';

/** Monday to Sunday. Today and the days before it can be tapped, to log a workout. */
export function WorkoutWidget() {
  const { t } = useTranslation();
  const { data } = useAppState();
  const [logging, setLogging] = useState(false);
  const [date, setDate] = useState<string>();
  const today = toDay(new Date());
  const workouts = workoutsInWeek(data.workouts, today);

  return (
    <Widget title={t('workouts.title')} status={t('workouts.status', { done: workouts.length, goal: data.settings.workoutGoal })}>
      <ol className={styles.week}>
        {weekOf(today).map((one) => {
          const trained = workouts.some((workout) => workout.date === one);
          const day = weekdayName(one);
          const isToday = one === today;
          return (
            <li key={one}>
              {one <= today ? (
                <button
                  type="button"
                  className={[styles.day, trained ? styles.trained : isToday ? styles.today : styles.past].join(' ')}
                  aria-label={
                    isToday
                      ? t(trained ? 'workouts.logAnother' : 'workouts.logToday')
                      : t(trained ? 'workouts.logAnotherOn' : 'workouts.logOn', { day })
                  }
                  onClick={() => {
                    setDate(isToday ? undefined : one);
                    setLogging(true);
                  }}
                >
                  {trained ? <Dumbbell size={20} aria-hidden /> : <Plus size={isToday ? 20 : 16} aria-hidden />}
                </button>
              ) : (
                <span className={styles.day} role="img" aria-label={t('workouts.noneOn', { day })} />
              )}
              <small aria-hidden className={isToday ? styles.now : undefined}>
                {weekdayShort(one)}
              </small>
            </li>
          );
        })}
      </ol>
      <LogWorkoutSheet open={logging} onOpenChange={setLogging} date={date} />
    </Widget>
  );
}

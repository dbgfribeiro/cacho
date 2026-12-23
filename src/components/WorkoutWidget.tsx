import { Dumbbell, Plus } from 'lucide-react';
import { useState } from 'react';
import { toDay, weekdayName, weekOf } from '../data/dates';
import { workoutsThisWeek } from '../data/rules';
import { newId, useAppState } from '../state/appState';
import { LogWorkout } from './LogWorkout';
import { Sheet } from './Sheet';
import { Widget } from './Widget';
import styles from './WorkoutWidget.module.scss';

/** Monday to Sunday. Today is the only day that can be tapped. */
export function WorkoutWidget() {
  const { data, dispatch, notify } = useAppState();
  const [logging, setLogging] = useState(false);
  const today = toDay(new Date());
  const workouts = workoutsThisWeek(data.workouts, today);

  return (
    <Widget title="Workouts" status={`${String(workouts.length)} of ${String(data.settings.workoutGoal)} this week`}>
      <ol className={styles.week}>
        {weekOf(today).map((date) => {
          const trained = workouts.some((workout) => workout.date === date);
          const name = weekdayName(date);
          return (
            <li key={date}>
              {date === today ? (
                <button
                  type="button"
                  className={[styles.day, trained ? styles.trained : styles.today].join(' ')}
                  aria-label={trained ? 'Trained today. Log another workout' : 'I trained today'}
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
                  aria-label={trained ? `Trained on ${name}` : `No workout on ${name}`}
                >
                  {trained && <Dumbbell size={20} aria-hidden />}
                </span>
              )}
              <small aria-hidden className={date === today ? styles.now : undefined}>
                {name.slice(0, 3)}
              </small>
            </li>
          );
        })}
      </ol>
      <Sheet title="What did you train?" open={logging} onOpenChange={setLogging}>
        <LogWorkout
          onLog={(time, areas) => {
            dispatch({ type: 'logWorkout', workout: { id: newId(), date: today, time, areas } });
            setLogging(false);
            notify('Workout logged.');
          }}
        />
      </Sheet>
    </Widget>
  );
}

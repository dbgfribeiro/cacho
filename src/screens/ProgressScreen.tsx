import { Dumbbell, Scale } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../components/Button';
import { LogWeight } from '../components/LogWeight';
import { Page, PageSection } from '../components/Page';
import { Sheet } from '../components/Sheet';
import { SnackWeek } from '../components/SnackWeek';
import { WeightChart } from '../components/WeightChart';
import { formatDay, toDay } from '../data/dates';
import { longestWait, snacksThisWeek, workoutsThisWeek } from '../data/rules';
import { areas, type Weight } from '../data/types';
import { useAppState } from '../state/appState';
import styles from './ProgressScreen.module.scss';

function changeText(first: Weight, last: Weight) {
  const change = Math.round((last.kg - first.kg) * 10) / 10;
  const since = `since ${formatDay(first.date)}`;
  if (change === 0) return `The same ${since}`;
  return `${Math.abs(change).toFixed(1)} kg ${change > 0 ? 'up' : 'down'} ${since}`;
}

export function ProgressScreen() {
  const { data, dispatch, notify } = useAppState();
  const [logging, setLogging] = useState(false);
  const today = toDay(new Date());

  const days = snacksThisWeek(data, today);
  const eaten = days.reduce((sum, day) => sum + day.eaten, 0);
  const planned = days.reduce((sum, day) => sum + day.planned, 0);

  const workouts = workoutsThisWeek(data.workouts, today);
  const trained = areas.filter((area) => workouts.some((workout) => workout.areas.includes(area)));
  const left = data.settings.workoutGoal - workouts.length;
  const waiting = longestWait(data.workouts, today);

  const first = data.weights[0];
  const last = data.weights.at(-1);

  return (
    <Page
      title="Progress"
      hero={
        <>
          <div>
            <p className={styles.over}>Snacks this week</p>
            <h2>
              {eaten} of {planned} eaten
            </h2>
          </div>
          <SnackWeek days={days} today={today} />
        </>
      }
    >
      <PageSection title="Workouts this week" icon={Dumbbell}>
        <p className={styles.number}>
          {workouts.length} <span>{left > 0 ? `done, ${String(left)} to go` : 'done, goal reached'}</span>
        </p>
        {(trained.length > 0 || waiting) && (
          <div className={styles.notes}>
            {trained.length > 0 && <p>Trained: {trained.join(', ').toLowerCase()}</p>}
            {waiting && (
              <p>
                You haven't trained {waiting.area.toLowerCase()} in {waiting.days} days.
              </p>
            )}
          </div>
        )}
      </PageSection>
      <PageSection title="Weight" icon={Scale}>
        {first && last ? (
          <>
            <p className={styles.number}>
              {last.kg.toFixed(1)} <span>kg</span>
            </p>
            {data.weights.length > 1 && <p className={styles.muted}>{changeText(first, last)}</p>}
            <WeightChart weights={data.weights} />
          </>
        ) : (
          <p>No weights yet. Once a week is enough.</p>
        )}
        <Button
          onClick={() => {
            setLogging(true);
          }}
        >
          Log weight
        </Button>
        {data.weights.length > 0 && (
          <ul className={styles.list}>
            {[...data.weights].reverse().map(({ date, kg }) => (
              <li key={date}>
                <time dateTime={date}>{formatDay(date)}</time>
                {kg.toFixed(1)} kg
              </li>
            ))}
          </ul>
        )}
      </PageSection>
      <Sheet title="Today's weight" open={logging} onOpenChange={setLogging}>
        <LogWeight
          onLog={(kg) => {
            dispatch({ type: 'logWeight', weight: { date: today, kg } });
            setLogging(false);
            notify('Weight logged.');
          }}
        />
      </Sheet>
    </Page>
  );
}

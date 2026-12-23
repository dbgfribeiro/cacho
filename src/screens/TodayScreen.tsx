import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/Button';
import { IconButton } from '../components/IconButton';
import { LogWorkout } from '../components/LogWorkout';
import { Peel } from '../components/Peel';
import { Sheet } from '../components/Sheet';
import { SnackStatus } from '../components/SnackStatus';
import { SpaceMenu } from '../components/SpaceMenu';
import { toDay } from '../data/dates';
import { dueTime, ideasFor, nextSnack, snackTime, workoutsThisWeek } from '../data/rules';
import { pairings } from '../data/pairings';
import type { Snack } from '../data/types';
import { newId, useAppState } from '../state/appState';
import styles from './TodayScreen.module.scss';

function glassesText(count: number) {
  if (count === 0) return 'No glasses yet';
  return count === 1 ? '1 glass so far' : `${String(count)} glasses so far`;
}

export function TodayScreen() {
  const { data, dispatch, notify } = useAppState();
  const { snacks, mainMeals, glasses, workouts, settings } = data;
  const navigate = useNavigate();
  const [logging, setLogging] = useState(false);
  const today = toDay(new Date());
  const trained = workoutsThisWeek(workouts, today).length;
  const next = nextSnack(data);
  const idea = next && ideasFor(data, pairings).find(({ title }) => !data.hiddenIdeas.includes(title));

  // Lunch and dinner are only there to show where the snacks fit.
  const day: { time: string; name: string; snack?: Snack }[] = [
    ...snacks.map((snack) => ({ time: snackTime(snack, mainMeals), name: snack.name, snack })),
    { time: mainMeals.lunch, name: 'Lunch' },
    { time: mainMeals.dinner, name: 'Dinner' },
  ].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <>
      <title>Today · Cacho</title>
      <meta name="theme-color" content="#ffd60a" />
      <div className={styles.place}>
        <SpaceMenu />
      </div>
      <header className={styles.next}>
        <Peel shape="short" />
        <h1>Today</h1>
        {next ? (
          <>
            <p className={styles.when}>
              {next.name} {next.movedTo ? 'again at' : 'at'} {dueTime(next, mainMeals)}
            </p>
            <h2>{idea?.title ?? 'Something from a shop'}</h2>
            <Button onClick={() => void navigate(`/snacks/${next.id}`)} floating>
              Open {next.name.toLowerCase()}
            </Button>
          </>
        ) : (
          <h2>No more snacks today</h2>
        )}
      </header>
      <div className={styles.rest}>
        <ul>
          {day.map(({ time, name, snack }) => (
            <li key={name} className={styles.row}>
              <time>{time}</time>
              <span className={snack ? styles.grow : styles.mainMeal}>{name}</span>
              {snack?.eaten && <SnackStatus status="eaten" />}
              {!snack?.eaten && snack?.movedTo && <SnackStatus status="moved" time={snack.movedTo} />}
            </li>
          ))}
        </ul>
        <div className={styles.row}>
          <span className={styles.grow}>
            Water
            <small aria-live="polite">{glassesText(glasses)}</small>
          </span>
          <IconButton icon={Plus} label="Add a glass of water" onClick={() => {
              dispatch({ type: 'addGlass' });
            }}
          />
        </div>
        <div className={styles.row}>
          <span className={styles.grow}>
            Workouts
            <small aria-live="polite">
              {trained} this week, goal {settings.workoutGoal}
            </small>
          </span>
        </div>
        <Button
          kind="soft"
          onClick={() => {
            setLogging(true);
          }}
        >
          I trained today
        </Button>
      </div>
      <Sheet title="What did you train?" open={logging} onOpenChange={setLogging}>
        <LogWorkout
          onLog={(time, areas) => {
            dispatch({ type: 'logWorkout', workout: { id: newId(), date: today, time, areas } });
            setLogging(false);
            notify('Workout logged.');
          }}
        />
      </Sheet>
    </>
  );
}

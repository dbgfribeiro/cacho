import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from '../components/Button';
import { IconButton } from '../components/IconButton';
import { MealStatus } from '../components/MealStatus';
import { Peel } from '../components/Peel';
import { SpaceMenu } from '../components/SpaceMenu';
import { dueTime, ideasFor, nextMeal } from '../data/rules';
import { ideas } from '../data/sample';
import { useAppState } from '../state/appState';
import styles from './TodayScreen.module.scss';

function glassesText(count: number) {
  if (count === 0) return 'No glasses yet';
  return count === 1 ? '1 glass so far' : `${String(count)} glasses so far`;
}

export function TodayScreen() {
  const { meals, foods, space, glasses, addGlass, notify } = useAppState();
  const navigate = useNavigate();
  const next = nextMeal(meals);
  const idea = next && ideasFor(next.kind, space.id, foods, ideas)[0];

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
              {next.name} {next.movedTo ? 'again at' : 'at'} {dueTime(next)}
            </p>
            <h2>{idea?.title ?? 'Something from a shop'}</h2>
            <Button onClick={() => void navigate(`/meals/${next.id}`)} floating>
              Open {next.name.toLowerCase()}
            </Button>
          </>
        ) : (
          <h2>That's all for today</h2>
        )}
      </header>
      <div className={styles.rest}>
        <ul>
          {meals
            .filter((meal) => meal.id !== next?.id)
            .map((meal) => (
              <li key={meal.id} className={styles.row}>
                <time>{meal.time}</time>
                <span className={styles.grow}>{meal.name}</span>
                {meal.eaten && <MealStatus status="eaten" />}
                {!meal.eaten && meal.movedTo && <MealStatus status="moved" time={meal.movedTo} />}
              </li>
            ))}
        </ul>
        <div className={styles.row}>
          <span className={styles.grow}>
            Water
            <small aria-live="polite">{glassesText(glasses)}</small>
          </span>
          <IconButton icon={Plus} label="Add a glass of water" onClick={addGlass} />
        </div>
        <Button
          kind="soft"
          onClick={() => {
            notify("Logging workouts isn't built yet.");
          }}
        >
          I trained today
        </Button>
      </div>
    </>
  );
}

import { X } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Button } from '../components/Button';
import { IconButton } from '../components/IconButton';
import { Peel } from '../components/Peel';
import { SpaceMenu } from '../components/SpaceMenu';
import { ideasFor, REMIND_AGAIN_MINUTES } from '../data/rules';
import { ideas } from '../data/sample';
import type { Meal } from '../data/types';
import { useAppState } from '../state/appState';
import styles from './SuggestionScreen.module.scss';

export function SuggestionScreen() {
  const { mealId } = useParams();
  const { meals } = useAppState();
  const meal = meals.find(({ id }) => id === mealId);
  return meal ? <Suggestion key={meal.id} meal={meal} /> : <Navigate to="/" replace />;
}

function Suggestion({ meal }: { meal: Meal }) {
  const { space, foods, eat, remindAgain, notify } = useAppState();
  const navigate = useNavigate();
  // "Show another" hides an idea for this suggestion only. Stock does not change.
  const [skipped, setSkipped] = useState<readonly string[]>([]);

  const possible = ideasFor(meal.kind, space.id, foods, ideas);
  const idea = possible.find(({ title }) => !skipped.includes(title));
  const plural = meal.kind === 'snack' ? 'snacks' : 'meals';
  const fromShop = meal.kind === 'snack' ? 'A banana or a yoghurt from a shop will do.' : 'A sandwich from a shop will do.';

  return (
    <main className={styles.screen}>
      <title>{`${meal.name} · Cacho`}</title>
      <meta name="theme-color" content="#ffd60a" />
      <Peel shape="full" />
      <div className={styles.bar}>
        <IconButton icon={X} label="Close" floating onClick={() => void navigate('/')} />
        <SpaceMenu />
      </div>
      <p className={styles.meal}>{meal.name}</p>
      <div aria-live="polite">
        {idea ? (
          <h1>{idea.title}</h1>
        ) : (
          <div className={styles.shop}>
            <h1>Something from a shop</h1>
            <p>
              {possible.length > 0
                ? `That's everything you have ${space.at}.`
                : `You're out of ${plural} ${space.at}.`}{' '}
              {fromShop}
            </p>
          </div>
        )}
      </div>
      <div className={styles.actions}>
        <Button
          floating
          onClick={() => {
            eat(meal.id);
            notify(`${meal.name} logged.`);
            void navigate('/');
          }}
        >
          I ate it
        </Button>
        <Button
          kind="glass"
          onClick={() => {
            notify(`Reminder moved to ${remindAgain(meal)}.`);
            void navigate('/');
          }}
        >
          Remind me in {REMIND_AGAIN_MINUTES} min
        </Button>
        {idea && (
          <div className={styles.pair}>
            <Button
              kind="glass"
              onClick={() => {
                notify("Picking what's missing isn't built yet.");
              }}
            >
              I don't have it
            </Button>
            <Button
              kind="glass"
              onClick={() => {
                setSkipped([...skipped, idea.title]);
              }}
            >
              Show another
            </Button>
          </div>
        )}
        {!idea && possible.length > 0 && (
          <Button
            kind="glass"
            onClick={() => {
              setSkipped([]);
            }}
          >
            Show them again
          </Button>
        )}
      </div>
    </main>
  );
}

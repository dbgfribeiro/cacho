import { X } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Button } from '../components/Button';
import { IconButton } from '../components/IconButton';
import { MissingFoods } from '../components/MissingFoods';
import { Peel } from '../components/Peel';
import { Sheet } from '../components/Sheet';
import { SpaceMenu } from '../components/SpaceMenu';
import { addMinutes, closestFirst, dueTime, ideasFor, placeText } from '../data/rules';
import { pairings } from '../data/pairings';
import type { Snack, SnackIdea } from '../data/types';
import { useAppState } from '../state/appState';
import styles from './SuggestionScreen.module.scss';

const list = new Intl.ListFormat('en-GB');

export function SuggestionScreen() {
  const { snackId } = useParams();
  const { data } = useAppState();
  const snack = data.snacks.find(({ id }) => id === snackId);
  return snack ? <Suggestion key={snack.id} snack={snack} /> : <Navigate to="/" replace />;
}

function Suggestion({ snack }: { snack: Snack }) {
  const { data, space, dispatch, notify } = useAppState();
  const { remindMinutes, hideFor } = data.settings;
  const navigate = useNavigate();
  // Ideas hidden by "Show another" for this suggestion. Stock does not change.
  const [skipped, setSkipped] = useState<readonly string[]>([]);

  // What is left of the last suggestion after "I don't have it".
  const [kept, setKept] = useState<readonly string[]>([]);
  const [picking, setPicking] = useState(false);

  const possible = closestFirst(ideasFor(data, pairings), kept);
  const idea = possible.find(({ title }) => !skipped.includes(title) && !data.hiddenIdeas.includes(title));

  const replaceMissing = ({ foods: wanted }: SnackIdea, missing: readonly string[]) => {
    dispatch({ type: 'markMissing', names: missing });
    setKept(wanted.filter((name) => !missing.includes(name)));
    setPicking(false);
    notify(`Added to your shopping list: ${list.format(missing)}.`);
  };

  return (
    <main className={styles.screen}>
      <title>{`${snack.name} · Cacho`}</title>
      <meta name="theme-color" content="#ffd60a" />
      <Peel shape="full" />
      <div className={styles.bar}>
        <IconButton icon={X} label="Close" floating onClick={() => void navigate('/')} />
        <SpaceMenu />
      </div>
      <p className={styles.snack}>{snack.name}</p>
      <div aria-live="polite">
        {idea ? (
          <h1>{idea.title}</h1>
        ) : (
          <div className={styles.shop}>
            <h1>Something from a shop</h1>
            <p>
              {possible.length > 0
                ? `That's everything you have ${placeText(space)}.`
                : `You're out of snacks ${placeText(space)}.`}{' '}
              A banana or a yoghurt from a shop will do.
            </p>
          </div>
        )}
      </div>
      <div className={styles.actions}>
        <Button
          floating
          onClick={() => {
            dispatch({ type: 'eat', snackId: snack.id });
            notify(`${snack.name} logged.`);
            void navigate('/');
          }}
        >
          I ate it
        </Button>
        <Button
          kind="glass"
          onClick={() => {
            const to = addMinutes(dueTime(snack, data.mainMeals), remindMinutes);
            dispatch({ type: 'moveSnack', snackId: snack.id, to });
            notify(`Reminder moved to ${to}.`);
            void navigate('/');
          }}
        >
          Remind me in {remindMinutes} min
        </Button>
        {idea && (
          <div className={styles.pair}>
            <Button
              kind="glass"
              onClick={() => {
                // With one food there is nothing to pick.
                if (idea.foods.length === 1) replaceMissing(idea, idea.foods);
                else setPicking(true);
              }}
            >
              I don't have it
            </Button>
            <Button
              kind="glass"
              onClick={() => {
                if (hideFor === 'day') dispatch({ type: 'hideIdea', title: idea.title });
                else setSkipped([...skipped, idea.title]);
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
              dispatch({ type: 'showIdeas' });
            }}
          >
            Show them again
          </Button>
        )}
      </div>
      {idea && (
        <Sheet title="What don't you have?" open={picking} onOpenChange={setPicking}>
          <MissingFoods
            foods={idea.foods}
            onConfirm={(missing) => {
              replaceMissing(idea, missing);
            }}
          />
        </Sheet>
      )}
    </main>
  );
}

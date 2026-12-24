import { Clock, X } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { CoverColour } from '../components/CoverColour';
import { IconButton } from '../components/IconButton';
import { MissingFoods } from '../components/MissingFoods';
import { Peel } from '../components/Peel';
import { Sheet } from '../components/Sheet';
import { SpaceMenu } from '../components/SpaceMenu';
import { WhySnack } from '../components/WhySnack';
import { boostFor, hasFood, inside, snackIdeas } from '../data/ideas';
import { closestFirst, extraFor, laterTime } from '../data/rules';
import { planFor, workoutIdeas, workoutToFeed, type Around } from '../data/training';
import type { Snack, SnackIdea } from '../data/types';
import { currentLanguage } from '../i18n';
import { ideaTitle, listText, placeText, preparationText } from '../i18n/text';
import { useAppState } from '../state/appState';
import { useNow } from '../state/useNow';
import styles from './SuggestionScreen.module.scss';

export function SuggestionScreen() {
  const { snackId } = useParams();
  const { data } = useAppState();
  const { t } = useTranslation();
  const now = useNow();
  const snack = data.snacks.find(({ id }) => id === snackId);
  const plan = planFor(data, data.day);
  // An old reminder can open a snack that is already logged, or a workout that is over.
  if (snack && !snack.eaten) return <Suggestion key={snack.id} name={snack.name} snack={snack} />;
  if (snackId === 'before' && plan?.time && !plan.ateBefore) return <Suggestion key="before" name={t('training.before')} workout="before" />;
  if (snackId === 'after' && workoutToFeed(data, now)) return <Suggestion key="after" name={t('training.after')} workout="after" />;
  return <Navigate to="/" replace />;
}

/** For one of the day's snacks, or for food before or after a workout. */
type SuggestionProps = { name: string } & ({ snack: Snack; workout?: undefined } | { snack?: undefined; workout: Around });

function Suggestion({ name, snack, workout }: SuggestionProps) {
  const { t } = useTranslation();
  const { data, space, dispatch, notify } = useAppState();
  const { remindMinutes, hideFor } = data.settings;
  const navigate = useNavigate();
  const now = useNow();
  const later = snack && laterTime(snack, data.mainMeals, remindMinutes, now);
  // Ideas hidden by "Show another" for this suggestion. Stock does not change.
  const [skipped, setSkipped] = useState<readonly string[]>([]);

  // What is left of the last suggestion after "I don't have it".
  const [kept, setKept] = useState<readonly string[]>([]);
  const [picking, setPicking] = useState(false);

  const possible = closestFirst(snack ? snackIdeas(data, snack.id) : workoutIdeas(data, workout), kept);
  const idea = possible.find(({ id }) => !skipped.includes(id) && !data.hiddenIdeas.includes(id));
  const extra = snack && extraFor(data, snack, idea, now);
  const foods = idea ? [...idea.foods, ...(extra ? [extra] : [])] : [];
  // Only offered, so nobody knows if it was eaten. It can still be marked as missing.
  const boost = snack && !extra ? boostFor(data, snack.id, idea) : undefined;
  const shown = boost ? [...foods, boost] : foods;

  const replaceMissing = ({ foods: wanted }: SnackIdea, missing: readonly string[]) => {
    dispatch({ type: 'markMissing', names: missing });
    setKept(wanted.filter((name) => !missing.includes(name)));
    setPicking(false);
    notify(t('suggestion.addedToList', { foods: listText(missing) }));
  };

  return (
    <main className={styles.screen}>
      <title>{`${name} · Cacho`}</title>
      <CoverColour />
      <Peel shape="full" />
      <div className={styles.bar}>
        <IconButton icon={X} label={t('common.close')} floating onClick={() => void navigate('/')} />
        <SpaceMenu />
      </div>
      <p className={styles.snack}>{name}</p>
      <div aria-live="polite">
        {idea ? (
          <>
            <h1>{ideaTitle(idea)}</h1>
            {idea.how && (
              <div className={styles.how}>
                <p className={styles.time}>
                  <Clock aria-hidden />
                  {preparationText(idea.how)}
                </p>
                <p>{idea.how.steps[currentLanguage()]}</p>
              </div>
            )}
            {extra && <p className={styles.extra}>{t('suggestion.extra', { food: extra })}</p>}
            {boost && <p className={styles.extra}>{t('suggestion.boost', { food: inside(boost) })}</p>}
          </>
        ) : (
          <div className={styles.shop}>
            <h1>{t('suggestion.shop')}</h1>
            <p>
              {t(possible.length > 0 ? 'suggestion.seenAll' : hasFood(data) ? 'suggestion.noMatch' : 'suggestion.outOf', { place: placeText(space) })}{' '}
              {t('suggestion.shopTip')}
            </p>
          </div>
        )}
      </div>
      {idea && (
        <WhySnack
          foods={foods.map((name) => data.foods.find((food) => food.name === name && food.spaceId === data.spaceId) ?? { name })}
          about={snack ? snack.id : workout}
        />
      )}
      <div className={styles.actions}>
        <Button
          floating
          onClick={() => {
            const eaten = idea && { id: idea.id, foods };
            if (snack) dispatch({ type: 'eat', snackId: snack.id, idea: eaten });
            else dispatch({ type: 'eatForWorkout', when: workout, idea: eaten });
            notify(snack ? t('suggestion.logged', { snack: name }) : t('training.logged'));
            void navigate('/');
          }}
        >
          {t('suggestion.ate')}
        </Button>
        {later && (
          <Button
            kind="glass"
            onClick={() => {
              dispatch({ type: 'moveSnack', snackId: snack.id, to: later });
              notify(t('suggestion.moved', { time: later }));
              void navigate('/');
            }}
          >
            {t('suggestion.remind', { minutes: remindMinutes })}
          </Button>
        )}
        {idea && (
          <div className={styles.pair}>
            <Button
              kind="glass"
              onClick={() => {
                // With one food there is nothing to pick.
                if (shown.length === 1) replaceMissing(idea, shown);
                else setPicking(true);
              }}
            >
              {t('suggestion.missing')}
            </Button>
            <Button
              kind="glass"
              onClick={() => {
                if (hideFor === 'day') dispatch({ type: 'hideIdea', id: idea.id });
                else setSkipped([...skipped, idea.id]);
              }}
            >
              {t('suggestion.another')}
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
            {t('suggestion.again')}
          </Button>
        )}
      </div>
      {idea && (
        <Sheet title={t('suggestion.whichMissing')} open={picking} onOpenChange={setPicking}>
          <MissingFoods
            foods={shown}
            onConfirm={(missing) => {
              replaceMissing(idea, missing);
            }}
          />
        </Sheet>
      )}
    </main>
  );
}

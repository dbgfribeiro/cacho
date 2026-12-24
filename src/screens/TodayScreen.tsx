import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Moon } from 'lucide-react';
import { Button } from '../components/Button';
import { DayLine } from '../components/DayLine';
import { Page } from '../components/Page';
import { Tip } from '../components/Tip';
import { ReminderTip } from '../components/ReminderTip';
import { SpaceMenu } from '../components/SpaceMenu';
import { TrainingCard } from '../components/TrainingCard';
import { WeightTip } from '../components/WeightTip';
import { WaterWidget } from '../components/WaterWidget';
import { WorkoutWidget } from '../components/WorkoutWidget';
import { firstIdea } from '../data/reminders';
import { dueTime, extraFor, isUnanswered, mealNow, nextSnack, snacksOver, snackTime } from '../data/rules';
import { ideaTitle, placeText } from '../i18n/text';
import { useAppState } from '../state/appState';
import { useNow } from '../state/useNow';
import styles from './TodayScreen.module.scss';

export function TodayScreen() {
  const { t } = useTranslation();
  const { data, space } = useAppState();
  const { mainMeals, settings } = data;
  const now = useNow();
  const meal = mealNow(mainMeals, now);
  const navigate = useNavigate();
  const next = nextSnack(data, now);
  const idea = next && firstIdea(data, next.id);
  const extra = next && extraFor(data, next, idea, now);
  const over = snacksOver(data, now);
  const [first] = data.snacks;
  const unanswered = next && isUnanswered(next, mainMeals, settings.missedAfter, now);

  return (
    <Page
      title={t('tabs.today')}
      action={<SpaceMenu />}
      hero={
        meal ? (
          <>
            <p className={styles.when}>{t('today.next', { snack: t(`today.${meal}`), time: mainMeals[meal] })}</p>
            <h2>{t(`today.${meal}Time`)}</h2>
          </>
        ) : next ? (
          <>
            <p className={styles.when}>
              {t(next.movedTo ? 'today.nextAgain' : 'today.next', { snack: next.name, time: dueTime(next, mainMeals) })}
            </p>
            <h2>{unanswered ? t('today.askLate', { snack: next.name.toLowerCase() }) : idea ? ideaTitle(idea) : t('suggestion.shop')}</h2>
            {extra && !unanswered && <p>{t('suggestion.extra', { food: extra })}</p>}
            <Button onClick={() => void navigate(`/snacks/${next.id}`)} floating>
              {t('today.open', { snack: next.name.toLowerCase() })}
            </Button>
          </>
        ) : over.meal ? (
          <>
            <p className={styles.when}>{t('today.next', { snack: t(`today.${over.meal}`), time: mainMeals[over.meal] })}</p>
            <h2>{t('today.snacksDone')}</h2>
          </>
        ) : (
          <>
            <Moon className={styles.moon} size={40} aria-hidden />
            <h2>{t(over.ateAll ? 'today.restAll' : 'today.rest')}</h2>
            {first && <p className={styles.when}>{t('today.tomorrow', { time: snackTime(first, mainMeals) })}</p>}
          </>
        )
      }
    >
      <DayLine now={now} food={data.foods.find(({ name }) => name === idea?.foods[0])} />
      <div className={styles.widgets}>
        {!data.foods.some(({ spaceId }) => spaceId === space.id) && (
          <Tip text={t('today.noFoods', { place: placeText(space) })} action={t('today.addFoods')} to="/spaces" />
        )}
        <TrainingCard now={now} />
        <ReminderTip />
        <WeightTip />
        <WaterWidget />
        <WorkoutWidget />
      </div>
    </Page>
  );
}

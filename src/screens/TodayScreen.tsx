import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { DayLine } from '../components/DayLine';
import { Page } from '../components/Page';
import { SpaceMenu } from '../components/SpaceMenu';
import { WaterWidget } from '../components/WaterWidget';
import { WorkoutWidget } from '../components/WorkoutWidget';
import { pairings } from '../data/pairings';
import { dueTime, ideasFor, nextSnack } from '../data/rules';
import { ideaTitle } from '../i18n/text';
import { useAppState } from '../state/appState';
import styles from './TodayScreen.module.scss';

export function TodayScreen() {
  const { t } = useTranslation();
  const { data } = useAppState();
  const { snacks, mainMeals } = data;
  const navigate = useNavigate();
  const next = nextSnack(data);
  const idea = next && ideasFor(data, pairings).find(({ id }) => !data.hiddenIdeas.includes(id));

  return (
    <Page
      title={t('tabs.today')}
      action={<SpaceMenu />}
      hero={
        next ? (
          <>
            <p className={styles.when}>
              {t(next.movedTo ? 'today.nextAgain' : 'today.next', { snack: next.name, time: dueTime(next, mainMeals) })}
            </p>
            <h2>{idea ? ideaTitle(idea) : t('suggestion.shop')}</h2>
            <Button onClick={() => void navigate(`/snacks/${next.id}`)} floating>
              {t('today.open', { snack: next.name.toLowerCase() })}
            </Button>
          </>
        ) : (
          <h2>{t('today.done')}</h2>
        )
      }
    >
      <DayLine snacks={snacks} mainMeals={mainMeals} food={data.foods.find(({ name }) => name === idea?.foods[0])} />
      <div className={styles.widgets}>
        <WaterWidget />
        <WorkoutWidget />
      </div>
    </Page>
  );
}

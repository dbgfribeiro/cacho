import { useNavigate } from 'react-router';
import { Button } from '../components/Button';
import { DayLine } from '../components/DayLine';
import { Page } from '../components/Page';
import { SpaceMenu } from '../components/SpaceMenu';
import { WaterWidget } from '../components/WaterWidget';
import { WorkoutWidget } from '../components/WorkoutWidget';
import { pairings } from '../data/pairings';
import { dueTime, ideasFor, nextSnack } from '../data/rules';
import { useAppState } from '../state/appState';
import styles from './TodayScreen.module.scss';

export function TodayScreen() {
  const { data } = useAppState();
  const { snacks, mainMeals } = data;
  const navigate = useNavigate();
  const next = nextSnack(data);
  const idea = next && ideasFor(data, pairings).find(({ title }) => !data.hiddenIdeas.includes(title));

  return (
    <Page
      title="Today"
      action={<SpaceMenu />}
      hero={
        next ? (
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
        )
      }
    >
      <DayLine snacks={snacks} mainMeals={mainMeals} food={idea?.foods[0]} />
      <div className={styles.widgets}>
        <WaterWidget />
        <WorkoutWidget />
      </div>
    </Page>
  );
}

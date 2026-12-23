import { useState } from 'react';
import { Button } from '../components/Button';
import { ChipGroup } from '../components/ChipGroup';
import { Field } from '../components/Field';
import { Page, PageSection } from '../components/Page';
import { Stepper } from '../components/Stepper';
import { SwitchRow } from '../components/SwitchRow';
import { fitsAround, snackTime, suggestedTime } from '../data/rules';
import type { MainMeals, Settings, Snack } from '../data/types';
import { useAppState } from '../state/appState';
import styles from './SettingsScreen.module.scss';

function MainMealTime({ meal, label }: { meal: keyof MainMeals; label: string }) {
  const { data, dispatch } = useAppState();
  const [time, setTime] = useState(data.mainMeals[meal]);
  const problem = (value: string) => {
    if (!value) return 'Choose a time';
    const times: MainMeals = { ...data.mainMeals, [meal]: value };
    const { lunch, dinner } = times;
    if (lunch < dinner) return undefined;
    return meal === 'lunch' ? `Choose a time before ${dinner}` : `Choose a time after ${lunch}`;
  };
  return (
    <Field
      type="time"
      label={label}
      value={time}
      error={problem(time)}
      onChange={(value) => {
        setTime(value);
        if (!problem(value)) dispatch({ type: 'setMainMeals', times: { [meal]: value } });
      }}
    />
  );
}

function SnackTime({ snack }: { snack: Snack }) {
  const { data, dispatch } = useAppState();
  const { mainMeals } = data;
  // Only holds a time that cannot be used, so the field follows lunch and dinner the rest of the time.
  const [draft, setDraft] = useState<string>();
  const suggested = suggestedTime(snack.id, mainMeals);
  const unfit =
    snack.id === 'morning'
      ? `Choose a time before ${mainMeals.lunch}`
      : `Choose a time between ${mainMeals.lunch} and ${mainMeals.dinner}`;
  return (
    <div className={styles.snack}>
      <Field
        type="time"
        label={snack.name}
        value={draft ?? snackTime(snack, mainMeals)}
        hint={snack.ownTime ? undefined : 'Suggested'}
        error={draft === undefined ? undefined : draft ? unfit : 'Choose a time'}
        onChange={(value) => {
          if (value && fitsAround(snack.id, value, mainMeals)) {
            setDraft(undefined);
            dispatch({ type: 'setSnackTime', snackId: snack.id, time: value === suggested ? undefined : value });
          } else setDraft(value);
        }}
      />
      {(snack.ownTime !== undefined || draft !== undefined) && (
        <Button
          kind="soft"
          small
          onClick={() => {
            setDraft(undefined);
            dispatch({ type: 'setSnackTime', snackId: snack.id });
          }}
        >
          Use {suggested}
        </Button>
      )}
    </div>
  );
}

/** Every change applies straight away, so there is no save button. */
export function SettingsScreen() {
  const { data, email, dispatch, notify, signOut } = useAppState();
  const { settings } = data;
  const change = (part: Partial<Settings>) => {
    dispatch({ type: 'changeSettings', settings: part });
  };

  return (
    <Page title="Settings">
      <PageSection title="Lunch and dinner">
        <p className={styles.explain}>Cacho plans your snacks around these times.</p>
        <div className={styles.times}>
          <MainMealTime meal="lunch" label="Lunch" />
          <MainMealTime meal="dinner" label="Dinner" />
        </div>
      </PageSection>
      <PageSection title="Snacks">
        <div className={styles.times}>
          {data.snacks.map((snack) => (
            <SnackTime key={snack.id} snack={snack} />
          ))}
        </div>
      </PageSection>
      <PageSection title="Reminders">
        <Choice
          label="When I ask for later, remind me after"
          value={settings.remindMinutes}
          options={{ 10: '10 min', 20: '20 min', 30: '30 min' }}
          onChange={(remindMinutes) => {
            change({ remindMinutes });
          }}
        />
        <Choice
          label="Stop waiting for an answer after"
          value={settings.missedAfter}
          options={{ 30: '30 min', 60: '1 hour', 120: '2 hours' }}
          onChange={(missedAfter) => {
            change({ missedAfter });
          }}
        />
      </PageSection>
      <PageSection title="Suggestions">
        <SwitchRow
          label="Add a little extra after a missed snack"
          checked={settings.extraAfterMissed}
          onChange={(extraAfterMissed) => {
            change({ extraAfterMissed });
          }}
        />
        <div className={styles.choice}>
          <p>Show another hides that food for</p>
          <ChipGroup
            label="Show another hides that food for"
            options={[
              { id: 'suggestion', name: 'This time' },
              { id: 'day', name: 'The rest of the day' },
            ]}
            value={settings.hideFor}
            onChange={(hideFor) => {
              change({ hideFor });
            }}
          />
        </div>
      </PageSection>
      <PageSection title="Workouts">
        <Stepper
          label="Workouts a week"
          value={settings.workoutGoal}
          min={1}
          max={7}
          onChange={(workoutGoal) => {
            change({ workoutGoal });
          }}
        />
        <SwitchRow
          label="Ask in the evening if I'm training tomorrow"
          checked={settings.askEvening}
          onChange={(askEvening) => {
            change({ askEvening });
          }}
        />
      </PageSection>
      <PageSection title="Account">
        <p>You are signed in as {email}.</p>
        <Button
          kind="soft"
          onClick={() => {
            signOut().catch(() => {
              notify("That didn't work. Check your connection and try again.");
            });
          }}
        >
          Sign out
        </Button>
      </PageSection>
    </Page>
  );
}

interface ChoiceProps {
  label: string;
  value: number;
  /** Minutes and how to show them. */
  options: Record<number, string>;
  onChange: (value: number) => void;
}

function Choice({ label, value, options, onChange }: ChoiceProps) {
  return (
    <div className={styles.choice}>
      <p>{label}</p>
      <ChipGroup
        label={label}
        options={Object.entries(options).map(([id, name]) => ({ id, name }))}
        value={String(value)}
        onChange={(id) => {
          onChange(Number(id));
        }}
      />
    </div>
  );
}

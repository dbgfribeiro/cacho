import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { BottleForm } from '../components/BottleForm';
import { Button } from '../components/Button';
import { ChipGroup } from '../components/ChipGroup';
import { Field } from '../components/Field';
import { IconButton } from '../components/IconButton';
import { NameForm } from '../components/NameForm';
import { Page, PageSection } from '../components/Page';
import { Sheet } from '../components/Sheet';
import { Stepper } from '../components/Stepper';
import { SwitchRow } from '../components/SwitchRow';
import { offered } from '../data/areas';
import { fitsAround, sameName, snackTime, suggestedTime } from '../data/rules';
import type { MainMeals, Settings, Snack } from '../data/types';
import { GLASS } from '../data/water';
import { litres } from '../i18n/text';
import { newId, useAppState } from '../state/appState';
import styles from './SettingsScreen.module.scss';

const pages = { times: Times, reminders: Reminders, suggestions: Suggestions, water: Water, workouts: Workouts };

/** One group of settings, opened from the list. Every change applies straight away, so there is no save button. */
export function SettingsPage() {
  const { page = '' } = useParams();
  if (!Object.hasOwn(pages, page)) return <Navigate to="/settings" replace />;
  const Content = pages[page as keyof typeof pages];
  return <Content />;
}

function useSettings() {
  const { data, dispatch } = useAppState();
  const change = (part: Partial<Settings>) => {
    dispatch({ type: 'changeSettings', settings: part });
  };
  return { settings: data.settings, change };
}

function Times() {
  const { t } = useTranslation();
  const { data } = useAppState();
  return (
    <Page title={t('settings.times.title')} back="/settings">
      <PageSection title={t('settings.times.meals')}>
        <p className={styles.explain}>{t('settings.times.about')}</p>
        <div className={styles.times}>
          <MainMealTime meal="lunch" label={t('today.lunch')} />
          <MainMealTime meal="dinner" label={t('today.dinner')} />
        </div>
      </PageSection>
      <PageSection title={t('settings.times.snacks')}>
        <div className={styles.times}>
          {data.snacks.map((snack) => (
            <SnackTime key={snack.id} snack={snack} />
          ))}
        </div>
      </PageSection>
    </Page>
  );
}

function MainMealTime({ meal, label }: { meal: keyof MainMeals; label: string }) {
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  const [time, setTime] = useState(data.mainMeals[meal]);
  const problem = (value: string) => {
    if (!value) return t('common.chooseTime');
    const times: MainMeals = { ...data.mainMeals, [meal]: value };
    const { lunch, dinner } = times;
    if (lunch < dinner) return undefined;
    return meal === 'lunch' ? t('settings.times.before', { time: dinner }) : t('settings.times.after', { time: lunch });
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
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  const { mainMeals } = data;
  // Only holds a time that cannot be used, so the field follows lunch and dinner the rest of the time.
  const [draft, setDraft] = useState<string>();
  const suggested = suggestedTime(snack.id, mainMeals);
  const unfit =
    snack.id === 'morning'
      ? t('settings.times.before', { time: mainMeals.lunch })
      : t('settings.times.between', { from: mainMeals.lunch, to: mainMeals.dinner });
  return (
    <div className={styles.snack}>
      <Field
        type="time"
        label={snack.name}
        value={draft ?? snackTime(snack, mainMeals)}
        hint={snack.ownTime ? undefined : t('settings.times.suggested')}
        error={draft === undefined ? undefined : draft ? unfit : t('common.chooseTime')}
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
          {t('settings.times.use', { time: suggested })}
        </Button>
      )}
    </div>
  );
}

function Reminders() {
  const { t } = useTranslation();
  const { settings, change } = useSettings();
  const minutes = (count: number) => t('settings.reminders.minutes', { count });
  return (
    <Page title={t('settings.reminders.title')} back="/settings">
      <Choice
        label={t('settings.reminders.later')}
        value={settings.remindMinutes}
        options={{ 10: minutes(10), 20: minutes(20), 30: minutes(30) }}
        onChange={(remindMinutes) => {
          change({ remindMinutes });
        }}
      />
      <Choice
        label={t('settings.reminders.missed')}
        value={settings.missedAfter}
        options={{
          30: minutes(30),
          60: t('settings.reminders.hours', { count: 1 }),
          120: t('settings.reminders.hours', { count: 2 }),
        }}
        onChange={(missedAfter) => {
          change({ missedAfter });
        }}
      />
    </Page>
  );
}

function Suggestions() {
  const { t } = useTranslation();
  const { settings, change } = useSettings();
  return (
    <Page title={t('settings.suggestions.title')} back="/settings">
      <SwitchRow
        label={t('settings.suggestions.extra')}
        checked={settings.extraAfterMissed}
        onChange={(extraAfterMissed) => {
          change({ extraAfterMissed });
        }}
      />
      <ChipGroup
        showLabel
        label={t('settings.suggestions.hide')}
        options={[
          { id: 'suggestion', name: t('settings.suggestions.hideOnce') },
          { id: 'day', name: t('settings.suggestions.hideDay') },
        ]}
        value={settings.hideFor}
        onChange={(hideFor) => {
          change({ hideFor });
        }}
      />
    </Page>
  );
}

function Water() {
  const { t } = useTranslation();
  const { settings, change } = useSettings();
  const { bottleMl } = settings;
  const [editing, setEditing] = useState(false);
  return (
    <Page title={t('water.title')} back="/settings">
      <Stepper
        label={t('settings.water.goal')}
        value={settings.waterGoal}
        min={4 * GLASS}
        max={16 * GLASS}
        step={GLASS}
        format={(ml) => `${litres(ml)} L`}
        onChange={(waterGoal) => {
          change({ waterGoal });
        }}
      />
      <div className={styles.bottle}>
        <p>
          {t('water.myBottle')}
          <small>{bottleMl ? t('settings.water.holds', { litres: litres(bottleMl) }) : t('settings.water.about')}</small>
        </p>
        <Button
          kind="soft"
          small
          onClick={() => {
            setEditing(true);
          }}
        >
          {t(bottleMl ? 'settings.water.change' : 'settings.water.set')}
        </Button>
      </div>
      <Sheet title={t('water.myBottle')} open={editing} onOpenChange={setEditing}>
        <BottleForm
          initial={bottleMl}
          onSave={(ml) => {
            change({ bottleMl: ml });
            setEditing(false);
          }}
        />
        {bottleMl && (
          <Button
            kind="soft"
            onClick={() => {
              change({ bottleMl: undefined });
              setEditing(false);
            }}
          >
            {t('settings.water.noBottle')}
          </Button>
        )}
      </Sheet>
    </Page>
  );
}

function Workouts() {
  const { t } = useTranslation();
  const { settings, change } = useSettings();
  return (
    <Page title={t('workouts.title')} back="/settings">
      <Stepper
        label={t('settings.workouts.goal')}
        value={settings.workoutGoal}
        min={1}
        max={7}
        onChange={(workoutGoal) => {
          change({ workoutGoal });
        }}
      />
      <SwitchRow
        label={t('settings.workouts.evening')}
        checked={settings.askEvening}
        onChange={(askEvening) => {
          change({ askEvening });
        }}
      />
      <Areas />
    </Page>
  );
}

/** What can be trained. Removing one keeps its past workouts. */
function Areas() {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const [adding, setAdding] = useState(false);
  const areas = offered(data.areas);
  const onlyOne = areas.length === 1;
  return (
    <PageSection title={t('settings.workouts.areas')}>
      <ul className={styles.areas}>
        {areas.map(({ id, name }) => (
          <li key={id}>
            <span>{name}</span>
            <IconButton
              icon={Trash2}
              label={t('settings.workouts.remove', { name })}
              disabled={onlyOne}
              onClick={() => {
                dispatch({ type: 'removeArea', id });
                notify(t('settings.workouts.removed', { name }));
              }}
            />
          </li>
        ))}
      </ul>
      {onlyOne && <p className={styles.explain}>{t('settings.workouts.lastOne')}</p>}
      <Button
        kind="soft"
        onClick={() => {
          setAdding(true);
        }}
      >
        <Plus aria-hidden />
        {t('settings.workouts.add')}
      </Button>
      <Sheet title={t('settings.workouts.add')} open={adding} onOpenChange={setAdding}>
        <NameForm
          label={t('common.name')}
          submitLabel={t('settings.workouts.addSubmit')}
          taken={areas.map(({ name }) => name)}
          onSubmit={(name) => {
            // The same name as a removed one brings it back, with its past workouts.
            const before = data.areas.find((area) => area.removed && sameName(area.name, name));
            dispatch({ type: 'addArea', id: before?.id ?? newId(), name });
            setAdding(false);
            notify(t('common.added', { name }));
          }}
        />
      </Sheet>
    </PageSection>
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
    <ChipGroup
      showLabel
      label={label}
      options={Object.entries(options).map(([id, name]) => ({ id, name }))}
      value={String(value)}
      onChange={(id) => {
        onChange(Number(id));
      }}
    />
  );
}

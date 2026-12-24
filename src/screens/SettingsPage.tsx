import { Download, Plus, Trash2, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { Badge } from '../components/Badge';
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
import { WeightForm } from '../components/WeightForm';
import { offered } from '../data/areas';
import { OTHER } from '../data/categories';
import { areaIcon } from '../data/icons';
import { MEALS, fitsAround, mealsAround, sameName, snackTime, suggestedTime } from '../data/rules';
import { eveningTime } from '../data/training';
import type { Settings, Snack } from '../data/types';
import { GLASS, WATER_TIMES } from '../data/water';
import { kilos, litres } from '../i18n/text';
import { exportAccount } from '../state/api';
import { newId, useAppState } from '../state/appState';
import { downloadData } from '../state/download';
import { sendTestReminder, turnOffReminders, turnOnReminders, useReminders } from '../state/reminders';
import { useMealTimes } from '../state/useMealTimes';
import { HowItWorks } from './HowItWorks';
import { WidgetSettings } from './WidgetSettings';
import styles from './SettingsScreen.module.scss';

const pages = { times: Times, reminders: Reminders, suggestions: Suggestions, categories: Categories, water: Water, workouts: Workouts, weight: WeightGoal, data: YourData, how: HowItWorks, widget: WidgetSettings };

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
  const { data, dispatch } = useAppState();
  const { times, problems, change } = useMealTimes();
  return (
    <Page title={t('settings.times.title')} back="/settings">
      <PageSection title={t('settings.times.meals')}>
        <p className={styles.explain}>{t('settings.times.about')}</p>
        <div className={styles.times}>
          {MEALS.map((meal) => (
            <Field
              key={meal}
              type="time"
              label={t(`today.${meal}`)}
              value={times[meal]}
              error={problems[meal]}
              onChange={(value) => {
                change(meal, value);
              }}
            />
          ))}
        </div>
      </PageSection>
      <PageSection title={t('settings.times.snacks')}>
        <div className={styles.times}>
          {data.snacks.map((snack) => (
            <SnackTime key={snack.id} snack={snack} />
          ))}
        </div>
        <div className={styles.choice}>
          <SwitchRow
            label={t('settings.times.night')}
            checked={data.snacks.some(({ id }) => id === 'night')}
            onChange={(on) => {
              dispatch({ type: 'setNightSnack', on });
            }}
          />
          <p className={styles.explain}>{t('settings.times.nightAbout')}</p>
        </div>
      </PageSection>
    </Page>
  );
}

function SnackTime({ snack }: { snack: Snack }) {
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  const { mainMeals } = data;
  // Only holds a time that cannot be used, so the field follows the main meals the rest of the time.
  const [draft, setDraft] = useState<string>();
  const suggested = suggestedTime(snack.id, mainMeals);
  const unfit = t('settings.times.between', mealsAround(snack.id, mainMeals));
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
  const { notify } = useAppState();
  const { settings, change } = useSettings();
  const status = useReminders();
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await action();
      if (done) notify(done);
    } catch {
      notify(t('common.offline'));
    }
    setBusy(false);
  };
  const isOn = status === 'on';
  const minutes = (count: number) => t('settings.reminders.minutes', { count });
  return (
    <Page title={t('settings.reminders.title')} back="/settings">
      <div className={styles.choice}>
        <SwitchRow
          label={t('settings.reminders.here')}
          checked={isOn}
          disabled={busy || (!isOn && status !== 'off')}
          onChange={(on) => void run(on ? turnOnReminders : turnOffReminders)}
        />
        {status !== 'checking' && <p className={styles.explain}>{t(`settings.reminders.status.${status}`)}</p>}
        {isOn && (
          <div>
            <Button kind="soft" disabled={busy} onClick={() => void run(sendTestReminder, t('settings.reminders.testSent'))}>
              {t('settings.reminders.test')}
            </Button>
          </div>
        )}
      </div>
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
      <div className={styles.choice}>
        <SwitchRow
          label={t('settings.suggestions.always')}
          checked={settings.alwaysBoost ?? false}
          onChange={(alwaysBoost) => {
            change({ alwaysBoost });
          }}
        />
        <p className={styles.explain}>{t('settings.suggestions.alwaysAbout')}</p>
      </div>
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

function YourData() {
  const { t } = useTranslation();
  const { notify, saveAll, deleteAccount } = useAppState();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
    } catch {
      notify(t('common.offline'));
    }
    setBusy(false);
  };
  return (
    <Page title={t('settings.data.title')} back="/settings">
      <div className={styles.choice}>
        <Button kind="soft" disabled={busy} onClick={() => void run(async () => downloadData(await saveAll().then(exportAccount)))}>
          <Download aria-hidden />
          {t('settings.data.download')}
        </Button>
        <p className={styles.explain}>{t('settings.data.downloadAbout')}</p>
      </div>
      <div className={styles.choice}>
        <Button
          kind="danger"
          disabled={busy}
          onClick={() => {
            setAsking(true);
          }}
        >
          <Trash2 aria-hidden />
          {t('settings.data.delete')}
        </Button>
        <p className={styles.explain}>{t('settings.data.deleteAbout')}</p>
      </div>
      <Sheet title={t('settings.data.deleteQuestion')} open={asking} onOpenChange={setAsking}>
        <p>{t('settings.data.deleteWarning')}</p>
        <Button kind="danger" disabled={busy} onClick={() => void run(deleteAccount)}>
          {t('settings.data.confirm')}
        </Button>
        <Button
          kind="soft"
          disabled={busy}
          onClick={() => {
            setAsking(false);
          }}
        >
          {t('settings.data.keep')}
        </Button>
      </Sheet>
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
      <WaterReminders />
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

function WaterReminders() {
  const { t } = useTranslation();
  const { settings, change } = useSettings();
  const phone = useReminders();
  const { remindWater = false, waterTimes = WATER_TIMES } = settings;
  // Holds an empty field, which cannot be saved.
  const [times, setTimes] = useState(waterTimes);
  return (
    <div className={styles.choice}>
      <SwitchRow
        label={t('settings.water.remind')}
        checked={remindWater}
        onChange={(on) => {
          change({ remindWater: on });
        }}
      />
      <p className={styles.explain}>
        {t(remindWater && phone !== 'on' && phone !== 'checking' ? 'settings.water.remindOff' : 'settings.water.remindAbout')}
      </p>
      {remindWater && (
        <div className={styles.times}>
          {times.map((time, i) => (
            <Field
              // The times have no names, and never change places.
              key={i}
              type="time"
              label={t('settings.water.time', { number: i + 1 })}
              value={time}
              error={time ? undefined : t('common.chooseTime')}
              onChange={(value) => {
                const changed = times.with(i, value);
                setTimes(changed);
                if (changed.every(Boolean)) change({ waterTimes: changed });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Workouts() {
  const { t } = useTranslation();
  const { data } = useAppState();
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
      <div className={styles.choice}>
        <SwitchRow
          label={t('settings.workouts.evening')}
          checked={settings.askEvening}
          onChange={(askEvening) => {
            change({ askEvening });
          }}
        />
        <p className={styles.explain}>{t('settings.workouts.eveningAbout', { time: eveningTime(data.mainMeals) })}</p>
      </div>
      <Areas />
    </Page>
  );
}

function WeightGoal() {
  const { t } = useTranslation();
  const { notify } = useAppState();
  const { settings, change } = useSettings();
  const { weightGoal } = settings;
  return (
    <Page title={t('settings.weight.title')} back="/settings">
      <p>{t('settings.weight.about')}</p>
      <WeightForm
        // Starts again when the goal is removed.
        key={weightGoal}
        label={t('settings.weight.goal')}
        submit={t('settings.weight.save')}
        initial={weightGoal ? kilos(weightGoal) : ''}
        onSave={(kg) => {
          change({ weightGoal: kg });
          notify(t('settings.weight.saved'));
        }}
      />
      {weightGoal && (
        <Button
          kind="soft"
          onClick={() => {
            change({ weightGoal: undefined });
            notify(t('settings.weight.removed'));
          }}
        >
          {t('settings.weight.remove')}
        </Button>
      )}
    </Page>
  );
}

/** What can be trained. Removing one keeps its past workouts. */
function Areas() {
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  const onlyOne = offered(data.areas).length === 1;
  return (
    <PageSection title={t('settings.workouts.areas')}>
      <NamedList
        all={data.areas}
        iconFor={areaIcon}
        locked={onlyOne}
        note={onlyOne ? t('settings.workouts.lastOne') : undefined}
        addLabel={t('settings.workouts.add')}
        removedText={(name) => t('settings.workouts.removed', { name })}
        onAdd={(id, name) => {
          dispatch({ type: 'addArea', id, name });
        }}
        onRemove={(id) => {
          dispatch({ type: 'removeArea', id });
        }}
      />
    </PageSection>
  );
}

function Categories() {
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  return (
    <Page title={t('settings.categories.title')} back="/settings">
      <NamedList
        all={data.categories.filter(({ id }) => id !== OTHER)}
        note={t('settings.categories.about')}
        addLabel={t('settings.categories.add')}
        removedText={(name) => t('settings.categories.removed', { name })}
        onAdd={(id, name) => {
          dispatch({ type: 'addCategory', id, name });
        }}
        onRemove={(id) => {
          dispatch({ type: 'removeCategory', id });
        }}
      />
    </Page>
  );
}

interface Named {
  id: string;
  name: string;
  preset?: string;
  removed?: boolean;
}

interface NamedListProps<T extends Named> {
  /** Also the removed ones, so they can be suggested and brought back. */
  all: readonly T[];
  iconFor?: (one: T) => LucideIcon;
  /** Nothing more can be removed. */
  locked?: boolean;
  note?: string;
  addLabel: string;
  removedText: (name: string) => string;
  onAdd: (id: string, name: string) => void;
  onRemove: (id: string) => void;
}

/** A list of names to add to and delete from. */
function NamedList<T extends Named>({ all, iconFor, locked, note, addLabel, removedText, onAdd, onRemove }: NamedListProps<T>) {
  const { t } = useTranslation();
  const { notify } = useAppState();
  const [adding, setAdding] = useState(false);
  const shown = offered(all);
  const suggested = all.filter(({ preset, removed }) => preset && removed);
  const add = (id: string, name: string) => {
    onAdd(id, name);
    setAdding(false);
    notify(t('common.added', { name }));
  };
  return (
    <>
      <ul className={styles.areas}>
        {shown.map((one) => (
          <li key={one.id}>
            {iconFor && <Badge icon={iconFor(one)} />}
            <span>{one.name}</span>
            <IconButton
              icon={Trash2}
              label={t('settings.delete', { name: one.name })}
              disabled={locked}
              onClick={() => {
                onRemove(one.id);
                notify(removedText(one.name));
              }}
            />
          </li>
        ))}
      </ul>
      {note && <p className={styles.explain}>{note}</p>}
      <Button
        kind="soft"
        onClick={() => {
          setAdding(true);
        }}
      >
        <Plus aria-hidden />
        {addLabel}
      </Button>
      <Sheet title={addLabel} open={adding} onOpenChange={setAdding}>
        <NameForm
          label={t('common.name')}
          submitLabel={t('settings.addSubmit')}
          taken={shown.map(({ name }) => name)}
          onSubmit={(name) => {
            // The same name as a removed one brings it back, with everything that used it.
            const before = all.find((one) => one.removed && sameName(one.name, name));
            add(before?.id ?? newId(), before?.name ?? name);
          }}
        />
        {suggested.length > 0 && (
          <ChipGroup
            showLabel
            label={t('settings.suggested')}
            options={suggested.map((one) => ({ ...one, icon: iconFor?.(one) }))}
            value=""
            onChange={(id) => {
              add(id, suggested.find((one) => one.id === id)?.name ?? '');
            }}
          />
        )}
      </Sheet>
    </>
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

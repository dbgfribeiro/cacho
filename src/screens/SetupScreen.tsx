import { ArrowLeft, Banana, Coffee, House, Moon, Plus, Utensils, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ChipGroup, ChipGroupMany } from '../components/ChipGroup';
import { CoverColour } from '../components/CoverColour';
import { FoodForm, type FoodDetails } from '../components/FoodForm';
import { IconButton } from '../components/IconButton';
import { NameForm } from '../components/NameForm';
import { Peel } from '../components/Peel';
import { Sheet } from '../components/Sheet';
import { byCategory } from '../data/categories';
import { foodIcon } from '../data/foodIcons';
import { firstIdea } from '../data/reminders';
import { MEALS, dueTime, sameName, snackTime } from '../data/rules';
import type { MainMeals } from '../data/types';
import { en } from '../i18n/en';
import { ideaTitle } from '../i18n/text';
import { newId, useAppState } from '../state/appState';
import { saveChoice } from '../state/device';
import { turnOnReminders, useReminders } from '../state/reminders';
import { useMealTimes } from '../state/useMealTimes';
import { useNow } from '../state/useNow';
import styles from './SetupScreen.module.scss';

const STEPS = 3;
const mealIcons = { breakfast: Coffee, lunch: Utensils, dinner: Moon };
const presets = ['home', 'office'] as const;
const foodNames = Object.keys(en.setup.foodNames) as (keyof typeof en.setup.foodNames)[];

/** Meals, foods and the first suggestion. Everything is saved as it changes, like in Settings. */
export function SetupScreen() {
  const [step, setStep] = useState(1);
  const { data, dispatch } = useAppState();
  const navigate = useNavigate();
  const next = () => {
    setStep(step + 1);
  };
  // A new account has to finish. Anyone repeating it can leave from the first step.
  const back =
    step > 1
      ? () => {
          setStep(step - 1);
        }
      : undefined;
  const leave = () => {
    dispatch({ type: 'finishSetup' });
    void navigate('/');
  };
  const bar = <Bar step={step} onBack={back} onClose={data.needsSetup ? undefined : leave} />;
  if (step === 1) return <Meals bar={bar} onNext={next} />;
  if (step === 2) return <Foods bar={bar} onNext={next} />;
  return <FirstSnack bar={bar} onDone={leave} />;
}

function Bar({ step, onBack, onClose }: { step: number; onBack?: () => void; onClose?: () => void }) {
  const { t } = useTranslation();
  return (
    <div className={styles.bar}>
      {onBack ? (
        <IconButton icon={ArrowLeft} label={t('common.back')} floating onClick={onBack} />
      ) : (
        onClose && <IconButton icon={X} label={t('common.close')} floating onClick={onClose} />
      )}
      <div role="img" aria-label={t('setup.step', { step, all: STEPS })} className={styles.steps}>
        {Array.from({ length: STEPS }, (_, i) => (
          <i key={i} className={i < step ? styles.reached : undefined} />
        ))}
      </div>
    </div>
  );
}

/** Takes VoiceOver to the new step. */
function Title({ children, large = false }: { children: ReactNode; large?: boolean }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus();
  }, []);
  return (
    <h1 ref={title} tabIndex={-1} className={large ? styles.large : undefined}>
      {children}
    </h1>
  );
}

interface StepProps {
  bar: ReactNode;
  onNext: () => void;
}

function Meals({ bar, onNext }: StepProps) {
  const { t } = useTranslation();
  const { data } = useAppState();
  const { times, problems, change } = useMealTimes();
  const meal = (id: keyof MainMeals) => (
    <li key={id}>
      <label>
        <Badge icon={mealIcons[id]} />
        <span>{t(`today.${id}`)}</span>
        <input
          type="time"
          value={times[id]}
          aria-invalid={problems[id] ? true : undefined}
          onChange={(event) => {
            change(id, event.target.value);
          }}
        />
      </label>
      {problems[id] && <p role="alert">{problems[id]}</p>}
    </li>
  );
  const snacks = data.snacks.map((snack) => (
    <li key={snack.id} className={styles.snack}>
      <Badge icon={Banana} tone="done" />
      <span>{snack.name}</span>
      <time>{snackTime(snack, data.mainMeals)}</time>
    </li>
  ));
  const [breakfast, lunch, dinner] = MEALS.map(meal);
  return (
    <main className={styles.cover}>
      <title>{`${t('setup.title')} · Cacho`}</title>
      <CoverColour />
      <Peel shape="full" />
      {bar}
      <Title>{t('setup.meals')}</Title>
      <ol className={styles.day}>
        {breakfast}
        {snacks[0]}
        {lunch}
        {snacks[1]}
        {dinner}
      </ol>
      <p className={styles.muted}>{t('setup.mealsAbout')}</p>
      <div className={styles.actions}>
        <Button floating disabled={Object.values(problems).some(Boolean)} onClick={onNext}>
          {t('setup.next')}
        </Button>
      </div>
    </main>
  );
}

function Foods({ bar, onNext }: StepProps) {
  const { t } = useTranslation();
  const { data, space, dispatch } = useAppState();
  const [adding, setAdding] = useState<'space' | 'food'>();
  // Foods added here go away again when they are unticked. Older ones only run out.
  const [added, setAdded] = useState<readonly string[]>([]);
  const here = data.foods.filter(({ spaceId }) => spaceId === space.id);
  const suggested = foodNames.map((id) => ({ name: t(`setup.foodNames.${id}`) })).filter(({ name }) => !here.some((food) => sameName(food.name, name)));
  const close = () => {
    setAdding(undefined);
  };

  const add = (food: FoodDetails) => {
    const id = newId();
    setAdded([...added, id]);
    dispatch({ type: 'addFood', id, spaceId: space.id, ...food });
  };
  const toggle = (name: string) => {
    const food = here.find((one) => one.name === name);
    if (!food) add({ name });
    else if (added.includes(food.id)) dispatch({ type: 'removeFood', id: food.id });
    else dispatch({ type: 'setAvailable', id: food.id, available: !food.available });
  };

  // Only the first time. Later, a tap to look around would leave an empty space behind.
  const missing = presets.filter(
    (preset) => data.needsSetup && !data.spaces.some((one) => one.preset === preset || sameName(one.name, t(`places.${preset}.name`))),
  );
  return (
    <main className={styles.screen}>
      <title>{`${t('setup.title')} · Cacho`}</title>
      <CoverColour />
      <header className={styles.top}>
        <Peel shape="short" />
        {bar}
        <Title>{t('setup.foods')}</Title>
        <ChipGroup
          label={t('common.space')}
          floating
          options={[
            ...data.spaces.map(({ id, name, preset }) => ({ id, name, icon: preset === 'home' ? House : undefined })),
            ...missing.map((preset) => ({ id: `new-${preset}`, name: t(`places.${preset}.name`) })),
            { id: 'other', name: t('setup.other'), icon: Plus },
          ]}
          value={space.id}
          onChange={(id) => {
            const preset = missing.find((one) => id === `new-${one}`);
            if (preset) dispatch({ type: 'addSpace', id: newId(), name: en.places[preset].name, preset });
            else if (id === 'other') setAdding('space');
            else dispatch({ type: 'chooseSpace', id });
          }}
        />
      </header>
      <div className={styles.panel}>
        {byCategory([...here, ...suggested], data.categories).map(({ category, foods }) => {
          const chosen = foods.flatMap(({ name }) => (here.some((food) => food.name === name && food.available) ? [name] : []));
          return (
            <ChipGroupMany
              key={category.id}
              label={category.name}
              showLabel
              options={foods.map((food) => ({ id: food.name, name: food.name, icon: foodIcon(food) }))}
              value={chosen}
              onChange={(names) => {
                for (const { name } of foods) if (names.includes(name) !== chosen.includes(name)) toggle(name);
              }}
            />
          );
        })}
        <Button
          kind="soft"
          onClick={() => {
            setAdding('food');
          }}
        >
          <Plus aria-hidden />
          {t('setup.otherFood')}
        </Button>
      </div>
      <div className={styles.bottom}>
        <Button floating onClick={onNext}>
          {t('setup.show')}
        </Button>
      </div>

      <Sheet title={t('spaces.add')} open={adding === 'space'} onOpenChange={close}>
        <NameForm
          label={t('common.name')}
          submitLabel={t('spaces.addSubmit')}
          taken={data.spaces.map(({ name }) => name)}
          onSubmit={(name) => {
            dispatch({ type: 'addSpace', id: newId(), name });
            close();
          }}
        />
      </Sheet>
      <Sheet title={t('setup.otherFood')} open={adding === 'food'} onOpenChange={close}>
        <FoodForm
          submitLabel={t('spaces.addFoodSubmit')}
          taken={here.map(({ name }) => name)}
          onSubmit={(food) => {
            add(food);
            close();
          }}
        />
      </Sheet>
    </main>
  );
}

function FirstSnack({ bar, onDone }: { bar: ReactNode; onDone: () => void }) {
  const { t } = useTranslation();
  const { data, notify } = useAppState();
  const now = useNow();
  const status = useReminders();
  const [busy, setBusy] = useState(false);
  // The next one still to come today, or the first one tomorrow.
  const today = data.snacks.find((snack) => !snack.eaten && dueTime(snack, data.mainMeals) > now);
  const snack = today ?? data.snacks[0];
  const idea = snack && firstIdea(data, snack.id);
  const food = idea ? ideaTitle(idea) : t('suggestion.shop');
  const time = snack && (today ? dueTime(snack, data.mainMeals) : snackTime(snack, data.mainMeals));

  const finish = () => {
    notify(t('setup.ready'));
    onDone();
  };
  const turnOn = async () => {
    setBusy(true);
    try {
      if (await turnOnReminders()) finish();
    } catch {
      notify(t('common.offline'));
    }
    setBusy(false);
  };

  return (
    <main className={styles.cover}>
      <title>{`${t('setup.title')} · Cacho`}</title>
      <CoverColour />
      <Peel shape="full" />
      {bar}
      <p className={styles.muted}>{t(today ? 'setup.today' : 'setup.tomorrow', { time })}</p>
      <Title large>{food}</Title>
      {!idea && <p>{t('setup.noFoods')}</p>}
      <div className={styles.actions}>
        {snack && (
          <div className={styles.preview} aria-hidden>
            <img src="/icon-192.png" alt="" />
            <p>
              <strong>{t(`reminders.${snack.id}`)}</strong>
              {food}
            </p>
            <time>{time}</time>
          </div>
        )}
        <p className={styles.ask}>{status === 'off' || status === 'checking' ? t('setup.ask') : t(`settings.reminders.status.${status}`)}</p>
        {status === 'off' ? (
          <>
            <Button floating disabled={busy} onClick={() => void turnOn()}>
              {t('setup.turnOn')}
            </Button>
            <Button
              kind="glass"
              disabled={busy}
              onClick={() => {
                // Today does not ask again straight away. Settings still has it.
                saveChoice('reminderTip', 'closed');
                finish();
              }}
            >
              {t('setup.later')}
            </Button>
          </>
        ) : (
          <Button floating onClick={finish}>
            {t('setup.start')}
          </Button>
        )}
      </div>
    </main>
  );
}

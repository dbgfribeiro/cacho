import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { addDays } from '../data/dates';
import { firstWorkoutIdea, foodBefore, planFor, trainingNow } from '../data/training';
import { ideaTitle } from '../i18n/text';
import { useAppState } from '../state/appState';
import { Button } from './Button';
import { Field } from './Field';
import { LogWorkoutSheet } from './LogWorkout';
import { Sheet } from './Sheet';
import styles from './TrainingCard.module.scss';

/** One question or plan about training on Today. Shows nothing most of the day. */
export function TrainingCard({ now }: { now: string }) {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const navigate = useNavigate();
  const [planning, setPlanning] = useState<string>();
  const [logging, setLogging] = useState(false);
  const current = trainingNow(data, now);
  const today = data.day;
  const tomorrow = addDays(today, 1);

  const answer = (date: string, time?: string) => {
    dispatch({ type: 'planWorkout', date, time });
    setPlanning(undefined);
  };
  const food = (when: 'before' | 'after') => {
    const idea = firstWorkoutIdea(data, when);
    return idea ? ideaTitle(idea) : t('suggestion.shop');
  };
  const see = (when: 'before' | 'after') => (
    <Button kind="soft" small onClick={() => void navigate(`/snacks/${when}`)}>
      {t('training.open')}
    </Button>
  );

  const content = () => {
    if (current?.about === 'after')
      return (
        <Card title={t('training.eatAfter')} note={food('after')}>
          {see('after')}
        </Card>
      );
    if (current?.about === 'did')
      return (
        <Card title={t('training.did')}>
          <Button
            kind="soft"
            small
            onClick={() => {
              setLogging(true);
            }}
          >
            {t('training.didYes')}
          </Button>
          <Button
            kind="soft"
            small
            onClick={() => {
              answer(today);
            }}
          >
            {t('training.no')}
          </Button>
        </Card>
      );
    if (current?.about === 'ask')
      return (
        <Card title={t('training.ask')}>
          <Button
            kind="soft"
            small
            onClick={() => {
              setPlanning(tomorrow);
            }}
          >
            {t('training.yes')}
          </Button>
          {(['no', 'unsure'] as const).map((reply) => (
            <Button
              key={reply}
              kind="soft"
              small
              onClick={() => {
                answer(tomorrow);
              }}
            >
              {t(`training.${reply}`)}
            </Button>
          ))}
        </Card>
      );
    if (!current) return null;

    const { plan, isToday } = current;
    const before = plan.ateBefore ? undefined : foodBefore(data, plan);
    const isOwn = before?.about === 'before';
    const what =
      before &&
      (before.about === 'before'
        ? food('before')
        : before.about === 'morning' || before.about === 'afternoon' || before.about === 'night'
          ? t(`snacks.${before.about}`).toLowerCase()
          : t(`today.${before.about}`).toLowerCase());
    return (
      <Card
        title={t(isToday ? 'training.today' : 'training.tomorrow', { time: plan.time })}
        note={before && (!isToday || now < plan.time) ? t('training.eatBefore', { time: before.time, food: what }) : undefined}
      >
        {isOwn && isToday && now < plan.time && see('before')}
        <Button
          kind="soft"
          small
          onClick={() => {
            setPlanning(plan.date);
          }}
        >
          {t('training.change')}
        </Button>
      </Card>
    );
  };

  const saved = planning === undefined ? undefined : planFor(data, planning)?.time;
  return (
    <>
      {content()}
      <Sheet
        title={t('training.when')}
        open={planning !== undefined}
        onOpenChange={() => {
          setPlanning(undefined);
        }}
      >
        <PlanForm
          // People tend to train at the same time.
          initial={saved ?? data.workouts.at(-1)?.time ?? '18:00'}
          onSave={(time) => {
            if (planning) answer(planning, time);
            notify(t('training.planned'));
          }}
          onCancel={
            saved
              ? () => {
                  if (planning) answer(planning);
                  notify(t('training.cancelled'));
                }
              : undefined
          }
        />
      </Sheet>
      <LogWorkoutSheet open={logging} onOpenChange={setLogging} plannedAt={planFor(data, today)?.time} />
    </>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className={styles.card} aria-label={title}>
      <h3>{title}</h3>
      {note && <p>{note}</p>}
      <div className={styles.actions}>{children}</div>
    </section>
  );
}

function PlanForm({ initial, onSave, onCancel }: { initial: string; onSave: (time: string) => void; onCancel?: () => void }) {
  const { t } = useTranslation();
  const [time, setTime] = useState(initial);
  return (
    <>
      <Field label={t('common.time')} type="time" value={time} onChange={setTime} error={time ? undefined : t('common.chooseTime')} />
      <Button
        disabled={!time}
        onClick={() => {
          onSave(time);
        }}
      >
        {t('training.save')}
      </Button>
      {onCancel && (
        <Button kind="soft" onClick={onCancel}>
          {t('training.cancel')}
        </Button>
      )}
    </>
  );
}

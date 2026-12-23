import { Dumbbell, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { offered } from '../data/areas';
import { timeNow, toDay } from '../data/dates';
import { areaIcon } from '../data/icons';
import { listText, weekdayName } from '../i18n/text';
import { newId, useAppState } from '../state/appState';
import { Badge } from './Badge';
import { Button } from './Button';
import { ChipGroupMany } from './ChipGroup';
import { Field } from './Field';
import { IconButton } from './IconButton';
import styles from './LogWorkout.module.scss';
import { Sheet } from './Sheet';

interface LogWorkoutSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When it was planned for. Without it, the time is now. */
  plannedAt?: string;
  /** A day before today. Without it, the workout was today. */
  date?: string;
}

/** Logs a workout, and deletes the ones already logged that day. */
export function LogWorkoutSheet({ open, onOpenChange, plannedAt, date }: LogWorkoutSheetProps) {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const day = date ?? toDay(new Date());
  const logged = data.workouts.filter((workout) => workout.date === day).sort((a, b) => a.time.localeCompare(b.time));
  const title =
    logged.length > 0
      ? t(date ? 'workouts.loggedOn' : 'workouts.loggedToday', { day: weekdayName(day) })
      : t(date ? 'workouts.questionOn' : 'workouts.question', { day: weekdayName(day) });
  return (
    <Sheet title={title} open={open} onOpenChange={onOpenChange}>
      {logged.length > 0 && (
        <>
          <ul className={styles.logged}>
            {logged.map(({ id, time, areas }) => {
              const names = listText(data.areas.filter((area) => areas.includes(area.id)).map(({ name }) => name));
              return (
                <li key={id}>
                  <Badge icon={Dumbbell} />
                  <p>
                    {names}
                    <small>{time}</small>
                  </p>
                  <IconButton
                    icon={Trash2}
                    label={t('workouts.delete', { areas: names, time })}
                    onClick={() => {
                      dispatch({ type: 'removeWorkout', id });
                      notify(t('workouts.deleted'));
                    }}
                  />
                </li>
              );
            })}
          </ul>
          <h3 className={styles.another}>{t('workouts.another')}</h3>
        </>
      )}
      <LogWorkout
        // On an earlier day the time now says nothing. The usual time is a better guess.
        plannedAt={plannedAt ?? (date && data.workouts.at(-1)?.time)}
        onLog={(time, areas) => {
          dispatch({ type: 'logWorkout', workout: { id: newId(), date: day, time, areas } });
          onOpenChange(false);
          notify(t('workouts.logged'));
        }}
      />
    </Sheet>
  );
}

function LogWorkout({ plannedAt, onLog }: { plannedAt?: string; onLog: (time: string, trained: readonly string[]) => void }) {
  const { t } = useTranslation();
  const { data } = useAppState();
  const [time, setTime] = useState(() => plannedAt ?? timeNow());
  const [trained, setTrained] = useState<readonly string[]>([]);
  return (
    <>
      <ChipGroupMany label={t('workouts.areas')} options={offered(data.areas).map((area) => ({ ...area, icon: areaIcon(area) }))} value={trained} onChange={setTrained} />
      <Field label={t('common.time')} type="time" value={time} onChange={setTime} error={time ? undefined : t('common.chooseTime')} />
      <Button
        disabled={trained.length === 0 || !time}
        onClick={() => {
          onLog(time, trained);
        }}
      >
        {t('workouts.log')}
      </Button>
    </>
  );
}

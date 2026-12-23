import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { offered } from '../data/areas';
import { timeNow, toDay } from '../data/dates';
import { areaIcon } from '../data/icons';
import { weekdayName } from '../i18n/text';
import { newId, useAppState } from '../state/appState';
import { Button } from './Button';
import { ChipGroupMany } from './ChipGroup';
import { Field } from './Field';
import { Sheet } from './Sheet';

interface LogWorkoutSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When it was planned for. Without it, the time is now. */
  plannedAt?: string;
  /** A day before today. Without it, the workout was today. */
  date?: string;
}

/** Logs a workout. */
export function LogWorkoutSheet({ open, onOpenChange, plannedAt, date }: LogWorkoutSheetProps) {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  return (
    <Sheet title={date ? t('workouts.questionOn', { day: weekdayName(date) }) : t('workouts.question')} open={open} onOpenChange={onOpenChange}>
      <LogWorkout
        // On an earlier day the time now says nothing. The usual time is a better guess.
        plannedAt={plannedAt ?? (date && data.workouts.at(-1)?.time)}
        onLog={(time, areas) => {
          dispatch({ type: 'logWorkout', workout: { id: newId(), date: date ?? toDay(new Date()), time, areas } });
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

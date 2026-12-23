import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { offered } from '../data/areas';
import { timeNow } from '../data/dates';
import { areaIcon } from '../data/icons';
import { useAppState } from '../state/appState';
import { Button } from './Button';
import { ChipGroupMany } from './ChipGroup';
import { Field } from './Field';

export function LogWorkout({ onLog }: { onLog: (time: string, trained: readonly string[]) => void }) {
  const { t } = useTranslation();
  const { data } = useAppState();
  const [time, setTime] = useState(timeNow);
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

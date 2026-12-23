import { useState } from 'react';
import { timeNow } from '../data/dates';
import { areas, type Area } from '../data/types';
import { Button } from './Button';
import { ChipGroupMany } from './ChipGroup';
import { Field } from './Field';

const options = areas.map((area) => ({ id: area, name: area }));

export function LogWorkout({ onLog }: { onLog: (time: string, trained: readonly Area[]) => void }) {
  const [time, setTime] = useState(timeNow);
  const [trained, setTrained] = useState<readonly Area[]>([]);
  return (
    <>
      <ChipGroupMany<Area> label="Areas trained" options={options} value={trained} onChange={setTrained} />
      <Field label="Time" type="time" value={time} onChange={setTime} error={time ? undefined : 'Choose a time'} />
      <Button
        disabled={trained.length === 0 || !time}
        onClick={() => {
          onLog(time, trained);
        }}
      >
        Log workout
      </Button>
    </>
  );
}

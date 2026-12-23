import { useState } from 'react';
import { parseWeight } from '../data/rules';
import { Button } from './Button';
import { Field } from './Field';
import styles from './NameForm.module.scss';

export function LogWeight({ onLog }: { onLog: (kg: number) => void }) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const kg = parseWeight(text);
        if (kg === undefined) setError('Type a weight in kilos, such as 70.5');
        else onLog(kg);
      }}
    >
      <Field
        label="Weight in kg"
        type="decimal"
        value={text}
        error={error}
        onChange={(value) => {
          setText(value);
          setError(undefined);
        }}
      />
      <Button type="submit">Log weight</Button>
    </form>
  );
}

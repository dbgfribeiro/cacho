import { useState } from 'react';
import { GLASS, parseBottle } from '../data/water';
import { Button } from './Button';
import { Field } from './Field';
import styles from './NameForm.module.scss';

export function BottleForm({ initial, onSave }: { initial?: number; onSave: (ml: number) => void }) {
  const [text, setText] = useState(initial ? String(initial) : '');
  const [error, setError] = useState<string>();
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const ml = parseBottle(text);
        if (ml === undefined) setError('Type a size from 100 to 5000 ml');
        else onSave(ml);
      }}
    >
      <p>Drink a whole one and add it with one tap. A glass counts as {GLASS} ml.</p>
      <Field
        label="How much it holds, in ml"
        type="decimal"
        value={text}
        error={error}
        hint="A 0.5 L bottle holds 500 ml."
        onChange={(value) => {
          setText(value);
          setError(undefined);
        }}
      />
      <Button type="submit">Save bottle</Button>
    </form>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseWeight } from '../data/rules';
import { Button } from './Button';
import { Field } from './Field';
import styles from './NameForm.module.scss';

interface WeightFormProps {
  label: string;
  submit: string;
  initial?: string;
  onSave: (kg: number) => void;
}

/** One weight in kilos: today's, or the goal. */
export function WeightForm({ label, submit, initial = '', onSave }: WeightFormProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(initial);
  const [error, setError] = useState<string>();
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const kg = parseWeight(text);
        if (kg === undefined) setError(t('progress.weightError'));
        else onSave(kg);
      }}
    >
      <Field
        label={label}
        type="decimal"
        value={text}
        error={error}
        onChange={(value) => {
          setText(value);
          setError(undefined);
        }}
      />
      <Button type="submit">{submit}</Button>
    </form>
  );
}

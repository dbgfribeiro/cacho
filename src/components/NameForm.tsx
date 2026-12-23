import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { sameName } from '../data/rules';
import { Button } from './Button';
import { Field } from './Field';
import styles from './NameForm.module.scss';

interface NameFormProps {
  label: string;
  submitLabel: string;
  initial?: string;
  /** Names already in use, without the one being edited. */
  taken: readonly string[];
  onSubmit: (name: string) => void;
  /** Use a softer button when the screen already has a main one. */
  soft?: boolean;
}

export function NameForm({ label, submitLabel, initial = '', taken, onSubmit, soft = false }: NameFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string>();
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const clean = name.trim();
        const existing = taken.find((other) => sameName(other, clean));
        if (!clean) setError(t('common.typeName'));
        else if (existing) setError(t('common.nameTaken', { name: existing }));
        else onSubmit(clean);
      }}
    >
      <Field
        label={label}
        value={name}
        error={error}
        onChange={(value) => {
          setName(value);
          setError(undefined);
        }}
      />
      <Button type="submit" kind={soft ? 'soft' : 'primary'}>
        {submitLabel}
      </Button>
    </form>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GLASS, parseBottle } from '../data/water';
import { Button } from './Button';
import { Field } from './Field';
import styles from './NameForm.module.scss';

export function BottleForm({ initial, onSave }: { initial?: number; onSave: (ml: number) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState(initial ? String(initial) : '');
  const [error, setError] = useState<string>();
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const ml = parseBottle(text);
        if (ml === undefined) setError(t('water.bottleError'));
        else onSave(ml);
      }}
    >
      <p>{t('water.bottleIntro', { ml: GLASS })}</p>
      <Field
        label={t('water.bottleLabel')}
        type="decimal"
        value={text}
        error={error}
        hint={t('water.bottleHint')}
        onChange={(value) => {
          setText(value);
          setError(undefined);
        }}
      />
      <Button type="submit">{t('water.saveBottle')}</Button>
    </form>
  );
}

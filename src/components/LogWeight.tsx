import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { parseWeight } from '../data/rules';
import { Button } from './Button';
import { Field } from './Field';
import styles from './NameForm.module.scss';

export function LogWeight({ onLog }: { onLog: (kg: number) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const kg = parseWeight(text);
        if (kg === undefined) setError(t('progress.weightError'));
        else onLog(kg);
      }}
    >
      <Field
        label={t('progress.weightLabel')}
        type="decimal"
        value={text}
        error={error}
        onChange={(value) => {
          setText(value);
          setError(undefined);
        }}
      />
      <Button type="submit">{t('progress.logWeight')}</Button>
    </form>
  );
}

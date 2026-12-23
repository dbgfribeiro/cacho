import { TextField } from '@radix-ui/themes';
import { CircleAlert } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Field.module.scss';

const inputs = {
  text: { type: 'text' },
  time: { type: 'time' },
  decimal: { type: 'text', inputMode: 'decimal' },
  email: { type: 'email', autoComplete: 'email', autoCapitalize: 'none' },
  code: { type: 'text', inputMode: 'numeric', autoComplete: 'one-time-code' },
} as const;

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /**
   * `time` uses 24-hour values, such as "13:00". `decimal` is text with a number keyboard, so a comma works too.
   * `code` lets the iPhone fill in the code it finds in the email.
   */
  type?: keyof typeof inputs;
  /** Small text under the field, for example "Suggested". */
  hint?: string;
  error?: string;
  /** The value has changed and is not saved yet. */
  changed?: boolean;
  disabled?: boolean;
}

export function Field({ label, value, onChange, type = 'text', hint, error, changed = false, disabled = false }: FieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const note = error ?? (changed ? t('common.notSaved') : hint);
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <TextField.Root
        id={id}
        autoComplete="off"
        {...inputs[type]}
        className={[styles.input, changed && styles.changed, error && styles.failed].filter(Boolean).join(' ')}
        value={value}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {note && (
        <p id={`${id}-note`} role={error ? 'alert' : undefined} className={[styles.note, error && styles.error].filter(Boolean).join(' ')}>
          {error && <CircleAlert size={16} aria-hidden />}
          {note}
        </p>
      )}
    </div>
  );
}

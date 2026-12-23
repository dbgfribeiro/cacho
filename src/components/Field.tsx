import { TextField } from '@radix-ui/themes';
import { CircleAlert } from 'lucide-react';
import { useId } from 'react';
import styles from './Field.module.scss';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** `time` uses 24-hour values, such as "13:00". `decimal` is text with a number keyboard, so a comma works too. */
  type?: 'text' | 'time' | 'decimal';
  /** Small text under the field, for example "Suggested". */
  hint?: string;
  error?: string;
  /** The value has changed and is not saved yet. */
  changed?: boolean;
  disabled?: boolean;
}

export function Field({ label, value, onChange, type = 'text', hint, error, changed = false, disabled = false }: FieldProps) {
  const id = useId();
  const note = error ?? (changed ? 'Not saved yet' : hint);
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <TextField.Root
        id={id}
        type={type === 'time' ? 'time' : 'text'}
        inputMode={type === 'decimal' ? 'decimal' : undefined}
        autoComplete="off"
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

import { TextField } from '@radix-ui/themes';
import { CircleAlert } from 'lucide-react';
import { useId } from 'react';
import styles from './TimeField.module.scss';

interface TimeFieldProps {
  label: string;
  /** 24-hour time, such as "13:00". */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** The value has changed and is not saved yet. */
  changed?: boolean;
  disabled?: boolean;
}

export function TimeField({ label, value, onChange, error, changed = false, disabled = false }: TimeFieldProps) {
  const id = useId();
  const note = error ?? (changed ? 'Not saved yet' : undefined);
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <TextField.Root
        id={id}
        type="time"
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
        <p id={`${id}-note`} className={[styles.note, error && styles.error].filter(Boolean).join(' ')}>
          {error && <CircleAlert size={16} aria-hidden />}
          {note}
        </p>
      )}
    </div>
  );
}

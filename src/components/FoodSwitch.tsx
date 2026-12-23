import { Switch } from '@radix-ui/themes';
import { useId } from 'react';
import styles from './FoodSwitch.module.scss';

interface FoodSwitchProps {
  name: string;
  available: boolean;
  onChange: (available: boolean) => void;
  /** Small text under the name, for example "On your shopping list". */
  note?: string;
  disabled?: boolean;
  failed?: boolean;
}

export function FoodSwitch({ name, available, onChange, note, disabled = false, failed = false }: FoodSwitchProps) {
  const id = useId();
  const text = failed ? "That didn't save" : note;
  return (
    <div className={[styles.row, failed && styles.failed].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={styles.name}>
        {name}
      </label>
      {text && (
        <small id={`${id}-note`} className={styles.note} role={failed ? 'alert' : undefined}>
          {text}
        </small>
      )}
      <Switch
        id={id}
        className={styles.switch}
        checked={available}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-describedby={text ? `${id}-note` : undefined}
      />
    </div>
  );
}

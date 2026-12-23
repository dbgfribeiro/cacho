import { Check } from 'lucide-react';
import { Checkbox } from 'radix-ui';
import styles from './CheckRow.module.scss';

interface CheckRowProps {
  label: string;
  note?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A row that can be ticked anywhere along its width. */
export function CheckRow({ label, note, checked, onChange }: CheckRowProps) {
  return (
    <Checkbox.Root
      className={styles.row}
      checked={checked}
      onCheckedChange={(state) => {
        onChange(state === true);
      }}
    >
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      <span className={styles.box}>
        <Checkbox.Indicator asChild>
          <Check size={16} strokeWidth={3} aria-hidden />
        </Checkbox.Indicator>
      </span>
    </Checkbox.Root>
  );
}

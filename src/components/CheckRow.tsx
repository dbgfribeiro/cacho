import { Check, type LucideIcon } from 'lucide-react';
import { Checkbox } from 'radix-ui';
import { Badge } from './Badge';
import styles from './CheckRow.module.scss';

interface CheckRowProps {
  label: string;
  icon?: LucideIcon;
  note?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A row that can be ticked anywhere along its width. */
export function CheckRow({ label, icon, note, checked, onChange }: CheckRowProps) {
  return (
    <Checkbox.Root
      className={styles.row}
      checked={checked}
      onCheckedChange={(state) => {
        onChange(state === true);
      }}
    >
      {icon && <Badge icon={icon} />}
      <span className={styles.name}>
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

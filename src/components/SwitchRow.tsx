import { Switch } from '@radix-ui/themes';
import type { LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from './Badge';
import styles from './SwitchRow.module.scss';

interface SwitchRowProps {
  label: string;
  /** A picture before the label. Turns grey when the switch is off. */
  icon?: LucideIcon;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Small text under the label, for example "On your shopping list". */
  note?: string;
  disabled?: boolean;
  failed?: boolean;
}

export function SwitchRow({ label, icon, checked, onChange, note, disabled = false, failed = false }: SwitchRowProps) {
  const { t } = useTranslation();
  const id = useId();
  const text = failed ? t('common.didNotSave') : note;
  return (
    <div className={[styles.row, failed && styles.failed].filter(Boolean).join(' ')}>
      {icon && (
        <span className={styles.icon}>
          <Badge icon={icon} tone={checked ? 'soft' : 'quiet'} />
        </span>
      )}
      <label htmlFor={id} className={styles.name}>
        {label}
      </label>
      {text && (
        <small id={`${id}-note`} className={styles.note} role={failed ? 'alert' : undefined}>
          {text}
        </small>
      )}
      <Switch
        id={id}
        className={styles.switch}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        aria-describedby={text ? `${id}-note` : undefined}
      />
    </div>
  );
}

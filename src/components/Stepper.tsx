import { Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './IconButton';
import styles from './Stepper.module.scss';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** How to show the value, for example with a unit. */
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, min, max, step = 1, format = String, onChange }: StepperProps) {
  const { t } = useTranslation();
  return (
    <div className={styles.row} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      <IconButton
        icon={Minus}
        label={t('common.less')}
        disabled={value <= min}
        onClick={() => {
          onChange(value - step);
        }}
      />
      <output>{format(value)}</output>
      <IconButton
        icon={Plus}
        label={t('common.more')}
        disabled={value >= max}
        onClick={() => {
          onChange(value + step);
        }}
      />
    </div>
  );
}

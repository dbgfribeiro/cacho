import { Minus, Plus } from 'lucide-react';
import { IconButton } from './IconButton';
import styles from './Stepper.module.scss';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  return (
    <div className={styles.row} role="group" aria-label={label}>
      <span className={styles.label}>{label}</span>
      <IconButton
        icon={Minus}
        label="One less"
        disabled={value <= min}
        onClick={() => {
          onChange(value - 1);
        }}
      />
      <output>{value}</output>
      <IconButton
        icon={Plus}
        label="One more"
        disabled={value >= max}
        onClick={() => {
          onChange(value + 1);
        }}
      />
    </div>
  );
}

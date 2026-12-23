import { ToggleGroup } from 'radix-ui';
import type { Space } from '../data/types';
import styles from './SpacePicker.module.scss';

interface SpacePickerProps {
  spaces: readonly Pick<Space, 'id' | 'name'>[];
  value: string;
  onChange: (id: string) => void;
  floating?: boolean;
  disabled?: boolean;
}

export function SpacePicker({ spaces, value, onChange, floating = false, disabled = false }: SpacePickerProps) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label="Space"
      className={[styles.group, floating && styles.floating].filter(Boolean).join(' ')}
      value={value}
      disabled={disabled}
      onValueChange={(id) => {
        // Radix sends an empty value when the selected space is tapped again. One space is always selected.
        if (id) onChange(id);
      }}
    >
      {spaces.map((space) => (
        <ToggleGroup.Item key={space.id} value={space.id} className={styles.space}>
          {space.name}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

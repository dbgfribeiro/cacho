import { ToggleGroup } from 'radix-ui';
import styles from './Segments.module.scss';

interface SegmentsProps<T extends string> {
  /** Read out by VoiceOver. */
  label: string;
  options: Record<T, string>;
  value: T;
  onChange: (id: T) => void;
}

/** Two or three views of the same thing, on glass. For choices that are saved, use `ChipGroup`. */
export function Segments<T extends string>({ label, options, value, onChange }: SegmentsProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      className={styles.segments}
      value={value}
      onValueChange={(id) => {
        // Radix sends an empty value when the selected one is tapped again.
        if (id) onChange(id as T);
      }}
    >
      {Object.entries<string>(options).map(([id, name]) => (
        <ToggleGroup.Item key={id} value={id} className={styles.segment}>
          {name}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

import { Star, type LucideIcon } from 'lucide-react';
import { ToggleGroup } from 'radix-ui';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './ChipGroup.module.scss';

interface Option<T extends string> {
  id: T;
  name: string;
  icon?: LucideIcon;
  /** Shows a star before the name. */
  favourite?: boolean;
}

interface GroupProps<T extends string> {
  /** Read out by VoiceOver, and shown above the chips with `showLabel`. */
  label: string;
  showLabel?: boolean;
  options: readonly Option<T>[];
  disabled?: boolean;
}

interface ChipGroupProps<T extends string> extends GroupProps<T> {
  value: T;
  onChange: (id: T) => void;
  /** Glass chips in one line that scrolls sideways. Otherwise they wrap. */
  floating?: boolean;
}

/** Choose exactly one. */
export function ChipGroup<T extends string>({ label, showLabel, options, disabled, value, onChange, floating }: ChipGroupProps<T>) {
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Only a floating row scrolls sideways. Keep the selected chip on screen, for example after adding a space.
    if (floating) chips.current?.querySelector('[data-state=on]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [floating, value]);

  return (
    <div className={styles.group}>
      {showLabel && <p aria-hidden>{label}</p>}
      <ToggleGroup.Root
        ref={chips}
        type="single"
        aria-label={label}
        className={[styles.chips, floating && styles.floating].filter(Boolean).join(' ')}
        value={value}
        disabled={disabled}
        onValueChange={(id) => {
          // Radix sends an empty value when the selected chip is tapped again. One is always selected.
          if (id) onChange(id as T);
        }}
      >
        <Chips options={options} />
      </ToggleGroup.Root>
    </div>
  );
}

interface ChipGroupManyProps<T extends string> extends GroupProps<T> {
  value: readonly T[];
  onChange: (ids: T[]) => void;
}

/** Choose any number. */
export function ChipGroupMany<T extends string>({ label, showLabel, options, disabled, value, onChange }: ChipGroupManyProps<T>) {
  return (
    <div className={styles.group}>
      {showLabel && <p aria-hidden>{label}</p>}
      <ToggleGroup.Root
        type="multiple"
        aria-label={label}
        className={styles.chips}
        value={[...value]}
        disabled={disabled}
        onValueChange={(ids) => {
          onChange(ids as T[]);
        }}
      >
        <Chips options={options} />
      </ToggleGroup.Root>
    </div>
  );
}

function Chips({ options }: { options: readonly Option<string>[] }) {
  const { t } = useTranslation();
  return options.map(({ id, name, icon: Icon, favourite }) => (
    <ToggleGroup.Item key={id} value={id} className={styles.chip}>
      {Icon && <Icon size={16} aria-hidden />}
      {favourite && <Star size={16} fill="currentColor" role="img" aria-label={t('common.favourite')} />}
      {name}
    </ToggleGroup.Item>
  ));
}

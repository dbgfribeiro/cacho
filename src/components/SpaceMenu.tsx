import { DropdownMenu } from '@radix-ui/themes';
import { ChevronDown } from 'lucide-react';
import { useAppState } from '../state/appState';
import styles from './SpaceMenu.module.scss';

/** Shows the current space and changes it. */
export function SpaceMenu() {
  const { spaces, space, chooseSpace } = useAppState();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        <button type="button" className={styles.trigger} aria-label={`You are at: ${space.name}. Change`}>
          {space.name}
          <ChevronDown size={16} aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" sideOffset={8} className={styles.menu}>
        <DropdownMenu.RadioGroup value={space.id} onValueChange={chooseSpace}>
          {spaces.map(({ id, name }) => (
            <DropdownMenu.RadioItem key={id} value={id} className={styles.item}>
              {name}
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

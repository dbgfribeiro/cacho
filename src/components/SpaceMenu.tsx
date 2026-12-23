import { DropdownMenu } from '@radix-ui/themes';
import { ChevronDown, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { favouriteFirst } from '../data/rules';
import { useAppState } from '../state/appState';
import styles from './SpaceMenu.module.scss';

/** Shows the current space and changes it. */
export function SpaceMenu() {
  const { t } = useTranslation();
  const { data, space, dispatch } = useAppState();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        <button type="button" className={styles.trigger} aria-label={t('spaces.menu', { name: space.name })}>
          {space.id === data.favouriteId && <Star size={16} fill="currentColor" aria-hidden />}
          {space.name}
          <ChevronDown size={16} aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end" sideOffset={8} className={styles.menu}>
        <DropdownMenu.RadioGroup value={space.id} onValueChange={(id) => {
            dispatch({ type: 'chooseSpace', id });
          }}>
          {favouriteFirst(data).map(({ id, name, favourite }) => (
            <DropdownMenu.RadioItem key={id} value={id} className={styles.item}>
              {name}
              {favourite && <Star size={16} fill="currentColor" role="img" aria-label={t('common.favourite')} />}
            </DropdownMenu.RadioItem>
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ShoppingItem } from '../data/rules';
import type { Space } from '../data/types';
import { Button } from './Button';
import { ChipGroupMany } from './ChipGroup';

interface PutAwayProps {
  items: readonly ShoppingItem[];
  spaces: readonly Space[];
  onConfirm: (items: ShoppingItem[]) => void;
}

/** Asks where each bought food goes. Starts with the spaces where it had run out. */
export function PutAway({ items, spaces, onConfirm }: PutAwayProps) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState(items);
  return (
    <>
      {chosen.map((item) => (
        <ChipGroupMany
          key={item.name}
          label={item.name}
          showLabel
          options={spaces}
          value={item.spaceIds}
          onChange={(spaceIds) => {
            setChosen((all) => all.map((other) => (other.name === item.name ? { ...other, spaceIds } : other)));
          }}
        />
      ))}
      <Button
        disabled={chosen.some(({ spaceIds }) => spaceIds.length === 0)}
        onClick={() => {
          onConfirm([...chosen]);
        }}
      >
        {t('shopping.confirm')}
      </Button>
    </>
  );
}

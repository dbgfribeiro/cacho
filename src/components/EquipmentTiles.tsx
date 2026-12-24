import { Check } from 'lucide-react';
import { ToggleGroup } from 'radix-ui';
import { useTranslation } from 'react-i18next';
import { EQUIPMENT, isEquipment, type Equipment } from '../data/equipment';
import { equipmentIcons } from './equipmentIcons';
import styles from './EquipmentTiles.module.scss';

interface EquipmentTilesProps {
  value: readonly Equipment[];
  onChange: (value: Equipment[]) => void;
}

/** One large tile for each thing. Any number can be on. */
export function EquipmentTiles({ value, onChange }: EquipmentTilesProps) {
  const { t } = useTranslation();
  return (
    <ToggleGroup.Root
      type="multiple"
      aria-label={t('equipment.title')}
      className={styles.tiles}
      value={[...value]}
      onValueChange={(ids) => {
        // In the usual order, whatever was tapped first.
        onChange(EQUIPMENT.filter((id) => ids.filter(isEquipment).includes(id)));
      }}
    >
      {EQUIPMENT.map((id) => {
        const Icon = equipmentIcons[id];
        return (
          <ToggleGroup.Item key={id} value={id} className={styles.tile}>
            <Icon size={24} aria-hidden />
            {t(`equipment.names.${id}`)}
            <span className={styles.check} aria-hidden>
              <Check size={14} strokeWidth={3} />
            </span>
          </ToggleGroup.Item>
        );
      })}
    </ToggleGroup.Root>
  );
}

import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { equipmentOf } from '../data/equipment';
import type { Space } from '../data/types';
import { listText, placeText } from '../i18n/text';
import { Badge } from './Badge';
import { equipmentIcons } from './equipmentIcons';
import styles from './EquipmentRow.module.scss';

const MOST_ICONS = 3;

/** What there is to prepare snacks with in a space. Opens the sheet to change it. */
export function EquipmentRow({ space, onClick }: { space: Space; onClick: () => void }) {
  const { t } = useTranslation();
  const equipment = equipmentOf(space);
  const count = t('equipment.count', { count: equipment.length, place: placeText(space) });
  const more = equipment.length - MOST_ICONS;
  return (
    <button type="button" className={styles.row} aria-haspopup="dialog" onClick={onClick}>
      <span className={styles.name}>
        {t('equipment.title')}
        <small>{count}</small>
        {/* The icons, in words. */}
        {equipment.length > 0 && <span className={styles.spoken}>{listText(equipment.map((id) => t(`equipment.names.${id}`)))}</span>}
      </span>
      <span className={styles.icons} aria-hidden>
        {equipment.slice(0, MOST_ICONS).map((id) => (
          <Badge key={id} icon={equipmentIcons[id]} />
        ))}
        {more > 0 && <span className={styles.more}>+{more}</span>}
      </span>
      <ChevronRight size={20} aria-hidden />
    </button>
  );
}

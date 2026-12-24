import { ChevronRight, Clock, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { foodIcon } from '../data/foodIcons';
import type { Around } from '../data/training';
import type { Food, Snack } from '../data/types';
import { benefitOf } from '../data/why';
import { Badge } from './Badge';
import { Sheet } from './Sheet';
import styles from './WhySnack.module.scss';

interface WhySnackProps {
  foods: readonly Pick<Food, 'name' | 'category' | 'icon' | 'suggested'>[];
  about: Snack['id'] | Around;
}

/** Opens what each food gives, and why it suits this time of the day. */
export function WhySnack({ foods, about }: WhySnackProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
      >
        {t('why.title')}
        <ChevronRight aria-hidden />
      </button>
      <Sheet title={t('why.title')} open={open} onOpenChange={setOpen}>
        <ul className={styles.reasons}>
          {foods.map((food) => {
            const benefit = benefitOf(food);
            return benefit && <Reason key={food.name} icon={foodIcon(food)} name={food.name} text={t(`why.gives.${benefit}`)} />;
          })}
          <Reason icon={Clock} name={t(`why.when.${about}`)} text={t(`why.now.${about}`)} />
        </ul>
      </Sheet>
    </>
  );
}

function Reason({ icon, name, text }: { icon: LucideIcon; name: string; text: string }) {
  return (
    <li className={styles.reason}>
      <Badge icon={icon} />
      <div>
        <p className={styles.name}>{name}</p>
        <p className={styles.text}>{text}</p>
      </div>
    </li>
  );
}

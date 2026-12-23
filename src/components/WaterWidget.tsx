import { GlassWater, Milk, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GLASS, totalMl } from '../data/water';
import type { Drink } from '../data/types';
import { drinksText, litres } from '../i18n/text';
import { useAppState } from '../state/appState';
import { BottleForm } from './BottleForm';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Liquid } from './Liquid';
import { Sheet } from './Sheet';
import styles from './WaterWidget.module.scss';
import { Widget } from './Widget';

/** The total for today, and one tap to add a glass or the person's own bottle. */
export function WaterWidget() {
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  const { drinks, settings } = data;
  const { bottleMl, waterGoal } = settings;
  const [asking, setAsking] = useState(false);
  const [move, setMove] = useState(0);
  const total = totalMl(drinks);

  const add = (drink: Drink) => {
    dispatch({ type: 'drink', drink });
    setMove((count) => count + 1);
  };

  return (
    <Widget
      title={t('water.title')}
      status={drinksText(drinks)}
      background={<Liquid level={Math.min(1, total / waterGoal)} move={move} />}
      action={
        drinks.length > 0 && (
          <IconButton
            icon={Undo2}
            label={t('water.undo')}
            floating
            onClick={() => {
              dispatch({ type: 'undoDrink' });
              setMove((count) => count + 1);
            }}
          />
        )
      }
    >
      <p className={styles.total} aria-live="polite">
        {litres(total)} L <span>{t('water.ofGoal', { litres: litres(waterGoal) })}</span>
      </p>
      <div className={styles.choices}>
        <Button
          kind="glass"
          aria-label={t('water.addGlass', { ml: GLASS })}
          onClick={() => {
            add({ kind: 'glass', ml: GLASS });
          }}
        >
          <GlassWater size={20} aria-hidden />
          {t('water.glass')}
        </Button>
        <Button
          kind="glass"
          aria-label={bottleMl ? t('water.addBottle', { ml: bottleMl }) : t('water.askBottle')}
          onClick={() => {
            if (bottleMl) add({ kind: 'bottle', ml: bottleMl });
            else setAsking(true);
          }}
        >
          <Milk size={20} aria-hidden />
          {bottleMl ? t('water.bottle') : t('water.setBottle')}
        </Button>
      </div>
      <Sheet title={t('water.myBottle')} open={asking} onOpenChange={setAsking}>
        <BottleForm
          onSave={(ml) => {
            dispatch({ type: 'changeSettings', settings: { bottleMl: ml } });
            setAsking(false);
          }}
        />
      </Sheet>
    </Widget>
  );
}

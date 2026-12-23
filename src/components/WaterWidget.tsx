import { GlassWater, Milk, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GLASS, glassLevels, totalMl } from '../data/water';
import { litres } from '../i18n/text';
import { useAppState } from '../state/appState';
import { BottleForm } from './BottleForm';
import { IconButton } from './IconButton';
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
  const total = totalMl(drinks);

  return (
    <Widget
      title={t('water.title')}
      status={t('water.status', { total: litres(total), goal: litres(waterGoal) })}
      action={
        <div className={styles.actions}>
          {drinks.length > 0 && (
            <IconButton
              icon={Undo2}
              label={t('water.undo')}
              floating
              onClick={() => {
                dispatch({ type: 'undoDrink' });
              }}
            />
          )}
          <IconButton
            icon={GlassWater}
            label={t('water.addGlass', { ml: GLASS })}
            floating
            onClick={() => {
              dispatch({ type: 'drink', drink: { kind: 'glass', ml: GLASS } });
            }}
          />
          <IconButton
            icon={Milk}
            label={bottleMl ? t('water.addBottle', { ml: bottleMl }) : t('water.askBottle')}
            floating
            onClick={() => {
              if (bottleMl) dispatch({ type: 'drink', drink: { kind: 'bottle', ml: bottleMl } });
              else setAsking(true);
            }}
          />
        </div>
      }
    >
      <div className={styles.glasses} aria-hidden>
        {glassLevels(total, waterGoal).map((level, i) => (
          <span key={i}>
            <span style={{ width: `${String(level * 100)}%` }} />
          </span>
        ))}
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

import { GlassWater, Milk, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { drinksText, GLASS, litres, totalMl } from '../data/water';
import type { Drink } from '../data/types';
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
      title="Water"
      status={drinksText(drinks)}
      background={<Liquid level={Math.min(1, total / waterGoal)} move={move} />}
      action={
        drinks.length > 0 && (
          <IconButton
            icon={Undo2}
            label="Take back the last drink"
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
        {litres(total)} L <span>of {litres(waterGoal)} L</span>
      </p>
      <div className={styles.choices}>
        <Button
          kind="glass"
          aria-label={`Add a glass, ${String(GLASS)} ml`}
          onClick={() => {
            add({ kind: 'glass', ml: GLASS });
          }}
        >
          <GlassWater size={20} aria-hidden />
          Glass
        </Button>
        <Button
          kind="glass"
          aria-label={bottleMl ? `Add a bottle, ${String(bottleMl)} ml` : 'Set the size of my bottle'}
          onClick={() => {
            if (bottleMl) add({ kind: 'bottle', ml: bottleMl });
            else setAsking(true);
          }}
        >
          <Milk size={20} aria-hidden />
          {bottleMl ? 'Bottle' : 'Set bottle'}
        </Button>
      </div>
      <Sheet title="My bottle" open={asking} onOpenChange={setAsking}>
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

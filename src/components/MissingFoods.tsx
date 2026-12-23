import { Check } from 'lucide-react';
import { Checkbox } from 'radix-ui';
import { useState } from 'react';
import { Button } from './Button';
import styles from './MissingFoods.module.scss';

interface MissingFoodsProps {
  foods: readonly string[];
  onConfirm: (missing: readonly string[]) => void;
}

/** Asks which foods in a suggestion have run out. */
export function MissingFoods({ foods, onConfirm }: MissingFoodsProps) {
  const [missing, setMissing] = useState<readonly string[]>([]);
  return (
    <>
      <div>
        {foods.map((name) => (
          <Checkbox.Root
            key={name}
            className={styles.food}
            checked={missing.includes(name)}
            onCheckedChange={(checked) => {
              setMissing(checked === true ? [...missing, name] : missing.filter((other) => other !== name));
            }}
          >
            {name}
            <span className={styles.box}>
              <Checkbox.Indicator asChild>
                <Check size={16} strokeWidth={3} aria-hidden />
              </Checkbox.Indicator>
            </span>
          </Checkbox.Root>
        ))}
      </div>
      <Button
        disabled={missing.length === 0}
        onClick={() => {
          onConfirm(missing);
        }}
      >
        Show something else
      </Button>
    </>
  );
}

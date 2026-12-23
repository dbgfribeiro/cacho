import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { CheckRow } from './CheckRow';

interface MissingFoodsProps {
  foods: readonly string[];
  onConfirm: (missing: readonly string[]) => void;
}

/** Asks which foods in a suggestion have run out. */
export function MissingFoods({ foods, onConfirm }: MissingFoodsProps) {
  const { t } = useTranslation();
  const [missing, setMissing] = useState<readonly string[]>([]);
  return (
    <>
      <div>
        {foods.map((name) => (
          <CheckRow
            key={name}
            label={name}
            checked={missing.includes(name)}
            onChange={(checked) => {
              setMissing((all) => (checked ? [...all, name] : all.filter((other) => other !== name)));
            }}
          />
        ))}
      </div>
      <Button
        disabled={missing.length === 0}
        onClick={() => {
          onConfirm(missing);
        }}
      >
        {t('suggestion.somethingElse')}
      </Button>
    </>
  );
}

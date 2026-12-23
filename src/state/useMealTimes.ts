import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MEALS } from '../data/rules';
import type { MainMeals } from '../data/types';
import { useAppState } from './appState';

/** The three main meals, for editing. Saved only when they are in order, so what shows without a problem is what is saved. */
export function useMealTimes() {
  const { t } = useTranslation();
  const { data, dispatch } = useAppState();
  const saved = data.mainMeals;
  const [times, setTimes] = useState(saved);

  const check = (all: MainMeals): Partial<MainMeals> => {
    const { breakfast, lunch, dinner } = { breakfast: all.breakfast || saved.breakfast, lunch: all.lunch || saved.lunch, dinner: all.dinner || saved.dinner };
    const order = {
      breakfast: breakfast < lunch ? undefined : t('settings.times.before', { time: lunch }),
      lunch: lunch > breakfast && lunch < dinner ? undefined : t('settings.times.between', { from: breakfast, to: dinner }),
      dinner: dinner > lunch ? undefined : t('settings.times.after', { time: lunch }),
    };
    return Object.fromEntries(MEALS.map((meal) => [meal, all[meal] ? order[meal] : t('common.chooseTime')]));
  };

  const change = (meal: keyof MainMeals, value: string) => {
    const changed = { ...times, [meal]: value };
    setTimes(changed);
    if (!Object.values(check(changed)).some(Boolean)) dispatch({ type: 'setMainMeals', times: changed });
  };
  return { times, problems: check(times), change };
}

import { Toast } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { addMinutes, dueTime, REMIND_AGAIN_MINUTES } from '../data/rules';
import * as sample from '../data/sample';
import { AppStateContext } from './appState';
import styles from './AppStateProvider.module.scss';

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [spaceId, setSpaceId] = useState('office');
  const [foods, setFoods] = useState(sample.foods);
  const [meals, setMeals] = useState(sample.meals);
  const [glasses, setGlasses] = useState(3);
  const [notice, setNotice] = useState({ id: 0, text: '' });

  const space = sample.spaces.find(({ id }) => id === spaceId);
  if (!space) throw new Error(`Unknown space: ${spaceId}`);

  return (
    <AppStateContext
      value={{
        spaces: sample.spaces,
        space,
        foods,
        meals,
        glasses,
        chooseSpace: setSpaceId,
        setAvailable: (foodId, available) => {
          setFoods((all) => all.map((food) => (food.id === foodId ? { ...food, available } : food)));
        },
        markMissing: (names) => {
          setFoods((all) =>
            all.map((food) => (food.spaceId === spaceId && names.includes(food.name) ? { ...food, available: false } : food)),
          );
        },
        eat: (mealId) => {
          setMeals((all) => all.map((meal) => (meal.id === mealId ? { ...meal, eaten: true } : meal)));
        },
        remindAgain: (meal) => {
          const movedTo = addMinutes(dueTime(meal), REMIND_AGAIN_MINUTES);
          setMeals((all) => all.map((other) => (other.id === meal.id ? { ...other, movedTo } : other)));
          return movedTo;
        },
        addGlass: () => {
          setGlasses((count) => count + 1);
        },
        notify: (text) => {
          setNotice(({ id }) => ({ id: id + 1, text }));
        },
      }}
    >
      <Toast.Provider duration={4000} swipeDirection="up">
        {children}
        {notice.text && (
          <Toast.Root key={notice.id} className={styles.notice}>
            <Toast.Description>{notice.text}</Toast.Description>
          </Toast.Root>
        )}
        <Toast.Viewport className={styles.viewport} />
      </Toast.Provider>
    </AppStateContext>
  );
}

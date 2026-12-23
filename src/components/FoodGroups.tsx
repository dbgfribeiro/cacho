import type { ReactNode } from 'react';
import { byCategory } from '../data/categories';
import { categoryIcon } from '../data/icons';
import type { Food } from '../data/types';
import { useAppState } from '../state/appState';
import styles from './FoodGroups.module.scss';

interface FoodGroupsProps<T> {
  foods: readonly T[];
  children: (food: T) => ReactNode;
}

/** Foods under the name of their category. */
export function FoodGroups<T extends Pick<Food, 'name' | 'category'>>({ foods, children }: FoodGroupsProps<T>) {
  const { data } = useAppState();
  return (
    <div className={styles.groups}>
      {byCategory(foods, data.categories).map(({ category, foods: inside }) => {
        const Icon = categoryIcon(category);
        return (
          <section key={category.id} aria-label={category.name}>
            <h3>
              <Icon size={16} aria-hidden />
              {category.name}
            </h3>
            {inside.map(children)}
          </section>
        );
      })}
    </div>
  );
}

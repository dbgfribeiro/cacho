import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { byCategory, categoryId, startCategories } from './categories';
import { foodIcon, foodIconId } from './foodIcons';
import { shoppingList } from './rules';
import { sampleData } from './sample';
import { Fish } from 'lucide-react';
import type { AppData } from './types';
import { upgrade } from './upgrade';

const data = sampleData('2026-12-23');

describe('food categories', () => {
  it('are suggested from the name, in English and Portuguese', () => {
    const names = ['Bananas', 'Cajus', 'Iogurte', 'Bolachas de água e sal', 'Água', 'Atum', 'Bolo de arroz', 'Húmus', 'Peanut butter', 'Something'];
    expect(names.map((name) => categoryId({ name }, startCategories))).toEqual([
      'fruit', 'nuts', 'dairy', 'grains', 'drinks', 'protein', 'sweets', 'vegetables', 'nuts', 'other',
    ]);
  });

  it('group foods, with Other last', () => {
    const foods = [{ name: 'Something' }, { name: 'Milk' }, { name: 'Apples' }, { name: 'Dates', category: 'mine' }];
    const groups = byCategory(foods, [...startCategories, { id: 'mine', name: 'Mine' }]);
    expect(groups.map(({ category, foods: inside }) => [category.id, inside.map(({ name }) => name)])).toEqual([
      ['fruit', ['Apples']],
      ['dairy', ['Milk']],
      ['mine', ['Dates']],
      ['other', ['Something']],
    ]);
  });

  it('can be removed and brought back, without losing foods', () => {
    const removed = reducer(data, { type: 'removeCategory', id: 'fruit' });
    expect(categoryId({ name: 'Apples' }, removed.categories)).toBe('other');
    expect(byCategory(removed.foods, removed.categories).flatMap(({ foods }) => foods)).toHaveLength(data.foods.length);
    const back = reducer(removed, { type: 'addCategory', id: 'fruit', name: 'Fruit' });
    expect(categoryId({ name: 'Apples' }, back.categories)).toBe('fruit');
    expect(reducer(data, { type: 'removeCategory', id: 'other' })).toBe(data);
  });

  it('are added to data saved without them', () => {
    expect(upgrade({ ...data, categories: undefined } as unknown as AppData)).toEqual(data);
  });
});

describe('a chosen icon and category', () => {
  const look = { icon: 'fish', category: 'drinks' };
  const milk = (state: AppData) => state.foods.filter(({ name }) => name === 'Milk').map(({ icon, category }) => ({ icon, category }));

  it('go to the same food in every space', () => {
    const edited = reducer(data, { type: 'editFood', id: 'office-Milk', name: 'Milk', ...look });
    expect(milk(edited)).toEqual([look, look, look]);
    expect(foodIcon({ name: 'Milk', ...look })).toBe(Fish);
  });

  it('follow a food to the shopping list and to a new space', () => {
    const edited = reducer(data, { type: 'editFood', id: 'home-Cashews', name: 'Cashews', ...look });
    expect(shoppingList(edited.foods).find(({ name }) => name === 'Cashews')).toMatchObject(look);
    const after = reducer(edited, { type: 'putAway', items: [{ name: 'Cashews', spaceIds: ['parents'] }] });
    expect(after.foods.find(({ id }) => id === 'parents-Cashews')).toMatchObject(look);
  });

  it('fall back to the suggestion when the icon is unknown', () => {
    expect(foodIconId({ name: 'Milk', icon: 'gone' })).toBe('milk');
  });
});

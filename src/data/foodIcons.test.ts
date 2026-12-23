import { Apple, Banana, Bean, Milk, Nut, Package, Sandwich, Wheat } from 'lucide-react';
import { expect, it } from 'vitest';
import { foodIcon } from './foodIcons';

it('finds a picture for foods in English and Portuguese', () => {
  const names = ['Bananas', 'Peanut butter', 'Cashews', 'Maçã', 'Barras de granola', 'Pão', 'Leite', 'Rice cakes', 'Something else'];
  expect(names.map((name) => foodIcon({ name }))).toEqual([Banana, Nut, Bean, Apple, Wheat, Sandwich, Milk, Wheat, Package]);
});

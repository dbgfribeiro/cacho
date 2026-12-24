import { describe, expect, it } from 'vitest';
import { benefitOf } from './why';

describe('what a food gives', () => {
  it.each([
    ['Iogurte', 'dairy'], ['Leite', 'dairy'], ['Pistáchios', 'energy'], ['Bananas', 'fruit'], ['Pão de sementes', 'starch'], ['Ovos', 'protein'], ['Húmus', 'pulses'],
  ])('knows it for %s', (name, benefit) => {
    expect(benefitOf({ name })).toBe(benefit);
  });

  it.each(['Pitanga', 'Chocolate', 'Leite de aveia', 'Iogurte de coco', 'Compota'])('says nothing about %s', (name) => {
    expect(benefitOf({ name })).toBeUndefined();
  });

  it('follows the category the person chose', () => {
    expect(benefitOf({ name: 'Anona', category: 'fruit' })).toBe('fruit');
  });
});

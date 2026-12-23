import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { pt } from '../i18n/pt';
import { reducer } from '../state/reducer';
import { ideasFor, notAsked, titleOf } from './ideas';
import { kindOf, standsAlone } from './kinds';
import { closestFirst } from './rules';
import { sampleData } from './sample';

const data = sampleData('2026-12-23');
const stock = (names: readonly string[]) => ({
  spaceId: 'home',
  foods: names.map((name) => ({ id: name, name, spaceId: 'home', available: true })),
});
const titles = (...names: string[]) => ideasFor(stock(names)).map((idea) => titleOf(idea, pt.ideas));
const kind = (name: string) => kindOf({ name });

describe('what a food is', () => {
  it.each([
    ['Queijo flamengo', 'cheese'], ['Queijo fresco', 'cheese'], ['Requeijão', 'cheese'], ['Pão de sementes', 'bread'], ['Pão de forma integral', 'bread'],
    ['Broa de milho', 'bread'], ['Bolachas de água e sal', 'cracker'], ['Tostas', 'cracker'], ['Bolachas de arroz', 'riceCake'], ['Bolacha Maria', 'biscuit'],
    ['Manteiga', 'butter'], ['Manteiga de amendoim', 'nutButter'], ['Peanut butter', 'nutButter'], ['Bolachas de manteiga', 'biscuit'], ['Amendoins', 'nuts'],
    ['Frutos secos', 'nuts'], ['Leite de aveia', 'milk'], ['Flocos de aveia', 'oats'], ['Leite de coco', 'pantry'], ['Iogurte grego', 'yoghurt'], ['Iogurte com morango', 'yoghurt'],
    ['Barras de cereais', 'bar'], ['Cereais', 'cereal'], ['Chocolate de leite', 'sweet'], ['Fiambre de peru', 'coldCut'], ['Hambúrguer', 'ready'], ['Maçãs', 'orchard'],
    ['Pineapple', 'fruit'], ['Kiwi', 'fruit'], ['Melão', 'fruit'], ['Macarrão', 'pantry'], ['Sumo de laranja', 'drink'], ['Café', 'drink'], ['Água', 'drink'],
    ['Batatas fritas', 'chips'], ['Batatas', 'pantry'], ['Tosta mista', 'ready'], ['Pão com queijo', 'ready'], ['Pão de queijo', 'ready'], ['Ovos', 'egg'], ['Atum em lata', 'fish'],
    ['Doce de morango', 'jam'], ['Marmelada', 'quince'], ['Mel', 'honey'], ['Tâmaras', 'dried'], ['Batido de proteína', 'ready'], ['Bolo da avó', 'sweet'],
  ])('knows that %s is %s', (name, expected) => {
    expect(kind(name)).toBe(expected);
  });

  it('follows the category the person chose for a food it does not know', () => {
    expect(kindOf({ name: 'Anona' })).toBe('unknown');
    expect(kindOf({ name: 'Anona', category: 'fruit' })).toBe('fruit');
  });
});

describe('suggestions', () => {
  it('never suggests cheese on its own, but with bread', () => {
    expect(titles('Queijo', 'Pão')).toEqual(['Pão com queijo']);
    expect(titles('Queijo flamengo', 'Pão de sementes', 'Fiambre')[0]).toBe('Pão de sementes com queijo flamengo e fiambre');
    expect(titles('Queijo')).toEqual([]);
    expect(titles('Queijo', 'Manteiga', 'Fiambre', 'Mel', 'Arroz', 'Água')).toEqual([]);
  });

  it('finds what goes together, and leaves out what does not', () => {
    expect(titles('Atum', 'Iogurte')).toEqual(['Iogurte']);
    expect(titles('Iogurte', 'Granola', 'Morangos')).toEqual(['Iogurte com granola e morangos', 'Iogurte com granola', 'Iogurte com morangos', 'Iogurte', 'Morangos']);
    expect(titles('Bananas', 'Barras de cereais')[0]).toBe('Banana e barra de cereais');
    expect(titles('Tostas', 'Abacate')).toEqual(['Tostas com abacate']);
    expect(titles('Queijo', 'Marmelada')).toEqual(['Queijo com marmelada']);
    expect(titles('Flocos de aveia', 'Leite', 'Banana')[0]).toBe('Flocos de aveia com leite e banana');
    expect(titles('Uvas', 'Leite')).toEqual(['Uvas', 'Leite']);
    expect(titles('Ovos', 'Pão')).toEqual(['Pão com ovos', 'Ovos']);
  });

  it('only puts foods that need company inside something', () => {
    const all = ['Queijo', 'Pão', 'Fiambre', 'Manteiga', 'Atum', 'Iogurte', 'Banana', 'Maçã', 'Nozes', 'Mel', 'Tostas', 'Leite', 'Aveia', 'Compota', 'Abacate', 'Ovos', 'Húmus', 'Cenoura', 'Azeite'];
    const ideas = ideasFor(stock(all));
    for (const { foods } of ideas) {
      expect(new Set(foods).size).toBe(foods.length);
      if (foods.length === 1) expect(standsAlone({ name: foods[0] ?? '' })).toBe(true);
    }
    expect(new Set(ideas.map(({ foods }) => [...foods].sort().join())).size).toBe(ideas.length);
    expect(ideas.flatMap(({ foods }) => foods)).not.toContain('Azeite');
  });

  it('shows something different after each idea when it can', () => {
    const [first, second] = ideasFor(stock(['Pão', 'Queijo', 'Fiambre', 'Ovos', 'Iogurte', 'Granola']));
    expect(second?.foods.some((name) => first?.foods.includes(name))).toBe(false);
  });

  it('only uses foods available in the current space', () => {
    const ideas = (state = data) => ideasFor(state).map((idea) => titleOf(idea, en.ideas));
    expect(ideas()[0]).toBe('Banana and peanuts');
    expect(ideas().join()).not.toContain('Yoghurt');
    expect(ideas(reducer(data, { type: 'chooseSpace', id: 'parents' }))[0]).toBe('Bread with cheese');
    expect(ideas(reducer(data, { type: 'addSpace', id: 'gym', name: 'Gym' }))).toEqual([]);
  });

  it('suggests a food it does not know, on its own', () => {
    expect(titles('Pitanga')).toEqual(['Pitanga']);
  });

  it('keeps the food that is left when another is missing', () => {
    const without = reducer(data, { type: 'markMissing', names: ['Peanuts'] });
    expect(closestFirst(ideasFor(without), ['Bananas'])[0]?.foods).toContain('Bananas');
    const noBananas = reducer(data, { type: 'markMissing', names: ['Bananas'] });
    expect(closestFirst(ideasFor(noBananas), ['Peanuts'])[0]?.foods).toEqual(['Apples', 'Peanuts']);
  });
});

describe('what the AI adds', () => {
  const home = stock(['Tapioca', 'Requeijão', 'Doce de abóbora', 'Pitanga']);
  const learned = { home: { asked: home.foods.map(({ name }) => name), alone: ['Pitanga', 'Requeijão'], together: [{ foods: ['Tapioca', 'Requeijão'], join: 'with' as const }] } };
  const shown = (state: Parameters<typeof ideasFor>[0]) => ideasFor(state).map((idea) => titleOf(idea, pt.ideas));

  it('joins foods the rules do not know, but cannot put cheese on its own', () => {
    expect(shown({ ...home, learned })).toEqual(['Tapioca com requeijão', 'Pitanga']);
  });

  it('is left out when something is missing, or in another space', () => {
    const without = home.foods.map((food) => ({ ...food, available: food.name !== 'Requeijão' }));
    expect(shown({ ...home, foods: without, learned })).toEqual(['Pitanga']);
    expect(shown({ ...home, learned: { office: learned.home } })).not.toContain('Tapioca com requeijão');
  });

  it('does not repeat what the rules already found', () => {
    const both = { home: { asked: ['Pão', 'Queijo'], alone: [], together: [{ foods: ['Queijo', 'Pão'], join: 'with' as const }] } };
    expect(shown({ ...stock(['Pão', 'Queijo']), learned: both })).toEqual(['Pão com queijo']);
  });

  it('is only asked again for a food it never saw', () => {
    const spaces = [{ id: 'home', name: 'Casa' }];
    expect(notAsked({ ...home, spaces })).toEqual({ spaceId: 'home', foods: learned.home.asked });
    expect(notAsked({ ...home, spaces, learned })).toBeUndefined();
    expect(notAsked({ foods: home.foods.slice(1), spaces, learned })).toBeUndefined();
    expect(notAsked({ foods: [...home.foods, ...stock(['Kefir']).foods], spaces, learned })?.foods).toContain('Kefir');
  });

  it('is kept by space, and goes with it', () => {
    const answer = learned.home;
    const once = reducer(data, { type: 'learnIdeas', spaceId: 'parents', learned: answer });
    expect(once.learned).toEqual({ parents: answer });
    const gone = reducer(once, { type: 'removeSpace', id: 'parents' });
    expect(reducer(gone, { type: 'learnIdeas', spaceId: 'parents', learned: answer })).toBe(gone);
    expect(reducer(gone, { type: 'learnIdeas', spaceId: data.spaceId, learned: answer }).learned).toEqual({ [data.spaceId]: answer });
  });
});

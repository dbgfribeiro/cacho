import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { pt } from '../i18n/pt';
import { reducer } from '../state/reducer';
import { boostFor, ideasFor, INSTRUCTIONS, notAsked, snackIdeas, titleOf } from './ideas';
import { isRich, kindOf, sizeOf, standsAlone } from './kinds';
import { closestFirst } from './rules';
import type { Equipment } from './equipment';
import { sampleData } from './sample';
import type { AppData, Dish, Snack, Space } from './types';

const data = sampleData('2026-12-23');
const stock = (names: readonly string[]) => ({
  spaceId: 'home',
  spaces: [{ id: 'home', name: 'Casa' }] as readonly Space[],
  foods: names.map((name) => ({ id: name, name, spaceId: 'home', available: true })),
});
/** The same foods, in a place with something to cook with. */
const kitchen = (names: readonly string[], equipment: readonly Equipment[] = ['stove']) => ({ ...stock(names), spaces: [{ id: 'home', name: 'Casa', equipment }] as readonly Space[] });
const titles = (...names: string[]) => ideasFor(kitchen(names)).map((idea) => titleOf(idea, pt.ideas, 'pt'));
const kind = (name: string) => kindOf({ name });

describe('what a food is', () => {
  it.each([
    ['Queijo flamengo', 'cheese'], ['Queijo fresco', 'cheese'], ['Requeijão', 'cheese'], ['Pão de sementes', 'bread'], ['Pão de forma integral', 'bread'],
    ['Broa de milho', 'bread'], ['Bolachas de água e sal', 'cracker'], ['Tostas', 'toast'], ['Bolachas', 'cracker'], ['Bolachas de arroz', 'riceCake'], ['Bolacha Maria', 'biscuit'],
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
    expect(titles('Ovos', 'Pão')).toEqual(['Pão com ovos', 'Ovos cozidos']);
    expect(titles('Bolachas', 'Queijo')).toEqual(['Bolachas com queijo']);
    expect(titles('Bolachas', 'Manteiga')).toEqual([]);
    expect(titles('Queijo', 'Compota')).toEqual([]);
  });

  it('only has raw eggs where there is something to cook them', () => {
    const withThese = (equipment: readonly Equipment[], ...names: string[]) => ideasFor(kitchen(names, equipment)).map((idea) => titleOf(idea, pt.ideas, 'pt'));
    for (const id of ['stove', 'microwave'] as const) expect(withThese([id], 'Ovos', 'Pão')).toEqual(['Pão com ovos', 'Ovos cozidos']);
    expect(withThese([], 'Ovos', 'Pão', 'Banana')).toEqual(['Banana']);
    expect(withThese(['blender', 'toaster', 'oven', 'kettle'], 'Ovos', 'Pão')).toEqual([]);
    expect(withThese([], 'Ovos cozidos', 'Pão')).toEqual(['Pão com ovos cozidos', 'Ovos cozidos']);
  });

  it('only puts foods that need company inside something', () => {
    const all = ['Queijo', 'Pão', 'Fiambre', 'Manteiga', 'Atum', 'Iogurte', 'Banana', 'Maçã', 'Nozes', 'Mel', 'Tostas', 'Leite', 'Aveia', 'Compota', 'Abacate', 'Ovos', 'Húmus', 'Cenoura', 'Azeite'];
    const ideas = ideasFor(kitchen(all));
    for (const { foods } of ideas) {
      expect(new Set(foods).size).toBe(foods.length);
      if (foods.length === 1) expect(standsAlone({ name: foods[0] ?? '' })).toBe(true);
    }
    expect(new Set(ideas.map(({ foods }) => [...foods].sort().join())).size).toBe(ideas.length);
    expect(ideas.flatMap(({ foods }) => foods)).not.toContain('Azeite');
  });

  it('shows something different after each idea when it can', () => {
    const [first, second] = ideasFor(kitchen(['Pão', 'Queijo', 'Fiambre', 'Ovos', 'Iogurte', 'Granola']));
    expect(second?.foods.some((name) => first?.foods.includes(name))).toBe(false);
  });

  it('only uses foods available in the current space', () => {
    const ideas = (state = data) => ideasFor(state).map((idea) => titleOf(idea, en.ideas, 'en'));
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

describe('the ideas for a snack', () => {
  const foods = ['Pão', 'Queijo', 'Ovos', 'Iogurte', 'Granola', 'Banana', 'Amendoins'];
  const home: AppData = { ...data, ...kitchen(foods), favouriteId: 'home' };
  const best = (state: AppData, id: Snack['id']) => {
    const [idea] = snackIdeas(state, id);
    if (!idea) throw new Error('Nothing to eat');
    return idea;
  };
  const eat = (state: AppData, id: Snack['id']) => reducer(state, { type: 'eat', snackId: id, idea: best(state, id) });
  const nextDay = (state: AppData, day: string) => reducer(state, { type: 'startDay', day });

  it('knows roughly how much there is to eat', () => {
    expect([['Banana'], ['Banana', 'Amendoins'], ['Pão', 'Queijo'], ['Pão', 'Manteiga'], ['Iogurte', 'Granola', 'Banana']].map(sizeOf)).toEqual([1, 2, 3, 2, 3]);
  });

  it('are lighter in the morning than in the afternoon', () => {
    expect(sizeOf(best(home, 'morning').foods)).toBe(2);
    expect(sizeOf(best(home, 'night').foods)).toBe(2);
    expect(sizeOf(best(home, 'afternoon').foods)).toBeGreaterThan(2);
    // Every idea is still there, for "Show another".
    expect(snackIdeas(home, 'morning')).toHaveLength(ideasFor(home).length);
    // With only bigger things around, one of those is better than nothing.
    expect(snackIdeas({ ...home, ...stock(['Pão', 'Queijo']) }, 'morning')[0]?.foods).toEqual(['Pão', 'Queijo']);
  });

  it('have plenty of energy first, when the size is the same', () => {
    expect([['Banana', 'Amendoins'], ['Iogurte', 'Granola'], ['Pão', 'Fiambre'], ['Iogurte', 'Banana'], ['Banana']].map(isRich)).toEqual([true, true, false, false, false]);
    expect(best({ ...home, ...kitchen(['Pão', 'Fiambre', 'Ovos']) }, 'afternoon').foods).toEqual(['Pão', 'Ovos']);
    expect(best({ ...home, ...stock(['Iogurte', 'Morangos', 'Granola']) }, 'morning').foods).toEqual(['Iogurte', 'Granola']);
  });

  it('come with something to add in the afternoon, when they are small or have little energy', () => {
    const boost = (foods: string[], others: string[], id: Snack['id'] = 'afternoon', hiddenIdeas: string[] = []) =>
      boostFor({ ...home, ...stock([...foods, ...others]), hiddenIdeas }, id, { id: 'x', foods });
    expect(boost(['Banana', 'Barras de cereais'], ['Leite', 'Amendoins'])).toBe('Amendoins');
    expect(boost(['Pão', 'Fiambre'], ['Amendoins', 'Leite', 'Queijo'])).toBe('Queijo');
    expect(boost(['Banana', 'Amendoins'], ['Leite', 'Queijo'])).toBe('Leite');
    expect(boost(['Pão', 'Fiambre'], ['Amendoins', 'Leite'])).toBe('Leite');
    // Nothing goes with it, it is enough already, it is still morning, or it was hidden.
    expect(boost(['Iogurte', 'Banana'], ['Leite', 'Queijo'])).toBeUndefined();
    expect(boost(['Pão', 'Queijo'], ['Leite', 'Amendoins'])).toBeUndefined();
    expect(boost(['Banana'], ['Amendoins'], 'morning')).toBeUndefined();
    expect(boost(['Banana'], ['Amendoins'], 'afternoon', ['Amendoins'])).toBeUndefined();
    // Unless the person wants more with every snack.
    const more = { ...home, ...stock(['Pão', 'Queijo', 'Leite']), settings: { ...home.settings, alwaysBoost: true } };
    for (const id of ['morning', 'afternoon', 'night'] as const) expect(boostFor(more, id, { id: 'x', foods: ['Pão', 'Queijo'] })).toBe('Leite');
    // Only with what is still there.
    const { foods, ...space } = stock(['Banana', 'Amendoins']);
    const ranOut = foods.map((food) => ({ ...food, available: food.name === 'Banana' }));
    expect(boostFor({ ...home, ...space, foods: ranOut }, 'afternoon', { id: 'x', foods: ['Banana'] })).toBeUndefined();
  });

  it('change after eating, on the same day and on the next ones', () => {
    let state = home;
    const eaten: string[] = [];
    for (const day of ['2026-12-23', '2026-12-24', '2026-12-25']) {
      state = nextDay(state, day);
      for (const id of ['morning', 'afternoon'] as const) {
        eaten.push(best(state, id).id);
        state = eat(state, id);
      }
    }
    // Never the same as the last two, so not on the same day or at the same time the next day.
    for (const [i, id] of eaten.entries()) expect(eaten.slice(i + 1, i + 3)).not.toContain(id);
    // As good as new after three days without it.
    expect(best(nextDay(eat(home, 'morning'), '2026-12-26'), 'morning').id).toBe(eaten[0]);
  });

  it('do not leave the afternoon with only a piece of fruit', () => {
    let state: AppData = { ...home, ...stock(['Banana', 'Amendoins', 'Barras de cereais', 'Maçãs']) };
    for (const day of ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']) {
      state = eat(nextDay(state, day), 'morning');
      expect(sizeOf(best(state, 'afternoon').foods)).toBe(2);
      state = eat(state, 'afternoon');
    }
  });

  it('repeat when there is nothing else', () => {
    const bread = { ...home, ...stock(['Pão', 'Queijo']) };
    expect(best(eat(bread, 'morning'), 'afternoon').foods).toEqual(['Pão', 'Queijo']);
  });
});

describe('what the AI adds', () => {
  const dish = (title: string, ...foods: string[]): Dish => ({ foods, title: { pt: title, en: `${title} (en)` }, uses: [] });
  const answer = (names: readonly string[], ...dishes: Dish[]) => ({ ...stock(names), learned: { home: { asked: names, equipment: [] as readonly Equipment[], withSteps: true as const, instructions: INSTRUCTIONS, alone: ['Pitanga'], dishes } } });
  const onStove = (names: readonly string[], ...dishes: Dish[]) => ({ ...answer(names, ...dishes.map((one) => ({ ...one, uses: ['stove'] as const }))), spaces: kitchen(names).spaces });
  const shown = (state: Parameters<typeof ideasFor>[0], language: 'en' | 'pt' = 'pt') => ideasFor(state).map((idea) => titleOf(idea, pt.ideas, language));
  const home = answer(['Tapioca', 'Requeijão', 'Doce de abóbora', 'Pitanga'], dish('Tapioca com requeijão', 'Tapioca', 'Requeijão'));
  const { learned } = home;

  it('comes first, with its own title in both languages', () => {
    expect(shown(home)).toEqual(['Tapioca com requeijão', 'Pitanga']);
    expect(shown(home, 'en')[0]).toBe('Tapioca com requeijão (en)');
  });

  it('can make several things with the same food, and the rules do not repeat them', () => {
    const eggs = onStove(['Ovos', 'Pão'], dish('Ovo cozido', 'Ovos'), dish('Ovos mexidos', 'Ovos'), dish('Torradas com ovo mexido', 'Pão', 'Ovos'));
    expect(shown(eggs)).toEqual(['Ovo cozido', 'Ovos mexidos', 'Torradas com ovo mexido']);
    expect(new Set(ideasFor(eggs).map(({ id }) => id)).size).toBe(3);
  });

  it('decides alone when there is enough to make, and the rules help when there is not', () => {
    const names = ['Iogurte', 'Granola', 'Bananas', 'Nozes', 'Pão', 'Queijo'];
    const dishes = [dish('Iogurte com granola', 'Iogurte', 'Granola'), dish('Banana com nozes', 'Bananas', 'Nozes'), dish('Pão com queijo', 'Pão', 'Queijo')];
    const full = answer(names, ...dishes);
    const enough = { ...full, learned: { home: { ...full.learned.home, alone: ['Bananas', 'Queijo'] } } };
    // Yoghurt is fine on its own for the rules, but the AI did not say so. Cheese is not, whatever it says.
    expect(shown(enough)).toEqual(['Iogurte com granola', 'Banana com nozes', 'Pão com queijo', 'Banana']);
    const noBread = { ...enough, foods: enough.foods.map((food) => ({ ...food, available: food.name !== 'Pão' })) };
    expect(shown(noBread).slice(0, 2)).toEqual(['Iogurte com granola', 'Banana com nozes']);
    expect(shown(noBread)).toContain('Iogurte com granola e banana');
    const withKiwi = { ...enough, foods: [...enough.foods, ...stock(['Kiwi']).foods] };
    expect(shown(withKiwi)).toContain('Kiwi');
  });

  it('is left out when it makes no sense', () => {
    const odd = onStove(
      ['Queijo', 'Compota', 'Bolachas', 'Manteiga', 'Ovos'],
      dish('Queijo', 'Queijo'),
      dish('Queijo com compota', 'Queijo', 'Compota'),
      dish('Bolachas com manteiga', 'Bolachas', 'Manteiga'),
      dish('Ovos mexidos com fiambre', 'Ovos'),
      dish('Omelete de queijo', 'Ovos', 'Queijo', 'Manteiga'),
    );
    expect(ideasFor(odd).filter(({ title }) => title).map(({ id }) => id)).toEqual(['Omelete de queijo']);
  });

  it('is left out when something is missing, or in another space', () => {
    const without = home.foods.map((food) => ({ ...food, available: food.name !== 'Requeijão' }));
    expect(shown({ ...home, foods: without })).toEqual(['Pitanga']);
    expect(shown({ ...home, learned: { office: learned.home } })).not.toContain('Tapioca com requeijão');
  });

  it('only uses the equipment of the space, and is asked again when that changes', () => {
    const milk = answer(['Leite', 'Bananas'], { ...dish('Batido de banana', 'Leite', 'Bananas'), uses: ['blender'] });
    const withThese = (equipment: readonly Equipment[]) => ({ ...milk, spaces: [{ id: 'home', name: 'Casa', equipment }] });
    expect(shown(milk)).not.toContain('Batido de banana');
    expect(shown(withThese(['blender']))[0]).toBe('Batido de banana');
    expect(notAsked(milk)).toBeUndefined();
    expect(notAsked(withThese(['blender']))?.equipment).toEqual(['blender']);
    expect(notAsked({ ...milk, foods: [], spaces: withThese(['blender']).spaces })).toBeUndefined();
  });

  it('is asked again when the answer is from before the AI named the dishes', () => {
    const { asked, alone } = learned.home;
    const old = { ...home, learned: { home: { asked, alone, together: [{ foods: ['Tapioca', 'Requeijão'], join: 'with' }] } } };
    expect(shown(old)).not.toContain('Tapioca com requeijão');
    expect(notAsked(old)?.foods).toEqual(asked);
  });

  it('says how to make it, and is asked again when the instructions were older', () => {
    const how = { minutes: 5, steps: { pt: 'Torra o pão.', en: 'Toast the bread.' } };
    const toast = answer(['Pão', 'Queijo'], { ...dish('Tosta de queijo', 'Pão', 'Queijo'), uses: ['toaster'], how });
    const state = { ...toast, spaces: [{ id: 'home', name: 'Casa', equipment: ['toaster'] as const }] };
    expect(ideasFor(state)[0]?.how).toEqual({ ...how, uses: ['toaster'] });
    expect(ideasFor(home)[0]?.how).toBeUndefined();
    const old = { home: { ...learned.home, instructions: undefined } };
    expect(shown({ ...home, learned: old })).toEqual(shown(home));
    expect(notAsked({ ...home, learned: old })?.foods).toEqual(learned.home.asked);
  });

  it('does not ask for a blender when the steps never use it', () => {
    const usesFor = (title: string, pt: string, en: string) => {
      const state = answer(['Iogurte', 'Bananas'], { ...dish(title, 'Iogurte', 'Bananas'), uses: ['blender'], how: { minutes: 3, steps: { pt, en } } });
      return ideasFor({ ...state, spaces: [{ id: 'home', name: 'Casa', equipment: ['blender'] }] })[0]?.how?.uses;
    };
    expect(usesFor('Iogurte com banana', 'Corta a banana e mistura com o iogurte.', 'Slice the banana and mix it with the yoghurt.')).toEqual([]);
    expect(usesFor('Batido de banana', 'Junta tudo e mistura bem.', 'Put it all together and mix well.')).toEqual(['blender']);
    expect(usesFor('Creme de banana', 'Tritura a banana com o iogurte.', 'Blend the banana with the yoghurt.')).toEqual(['blender']);
  });

  it('only cooks raw eggs on a stove or in a microwave', () => {
    const withEggs = (egg: string, ...uses: Equipment[]) => shown({ ...answer([egg, 'Pão'], { ...dish('Torradas com ovo', egg, 'Pão'), uses }), spaces: kitchen([], ['stove', 'toaster', 'kettle']).spaces });
    expect(withEggs('Ovos', 'stove', 'toaster')).toContain('Torradas com ovo');
    expect(withEggs('Ovos', 'kettle', 'toaster')).not.toContain('Torradas com ovo');
    expect(withEggs('Ovos cozidos', 'toaster')).toContain('Torradas com ovo');
  });

  it('has no toast or bread without bread', () => {
    const withThese = (title: string, ...names: string[]) => shown(answer(names, dish(title, ...names)));
    expect(withThese('Torradas com Nutella', 'Nutella')).not.toContain('Torradas com Nutella');
    expect(withThese('Pão com mel', 'Mel', 'Manteiga')).not.toContain('Pão com mel');
    expect(withThese('Torradas com Nutella', 'Nutella', 'Pão de forma')).toContain('Torradas com Nutella');
    expect(withThese('Tostas com mel', 'Mel', 'Bolachas de água e sal')).toContain('Tostas com mel');
    // A brand the app does not know can be bread, and sponge cake has it in the name.
    expect(withThese('Torradas com mel', 'Mel', 'Panrico')).toContain('Torradas com mel');
    expect(withThese('Pão de ló com iogurte', 'Pão de ló', 'Iogurte')).toContain('Pão de ló com iogurte');
  });

  it('is left out when it needs heat and does not say what to use', () => {
    const how = { minutes: 10, steps: { pt: 'Cozinha os ovos em água. Corta o pão e põe o ovo por cima.', en: 'Boil the eggs. Cut the bread and put the egg on top.' } };
    const eggs = answer(['Pão', 'Ovos'], { ...dish('Pão com ovo cozido', 'Pão', 'Ovos'), how });
    expect(shown(eggs)).not.toContain('Pão com ovo cozido');
  });

  it('is only asked again for a food it never saw', () => {
    const { spaces } = home;
    expect(notAsked({ foods: home.foods, spaces })).toEqual({ spaceId: 'home', foods: learned.home.asked, equipment: [] });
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

import { fineAlone, kindOf, type Kind } from './kinds';
import { sameName } from './rules';
import type { AppData, SnackIdea } from './types';

interface Recipe {
  join: 'with' | 'and';
  /** One food for each part, of any of its kinds. */
  parts: readonly (readonly Kind[])[];
}

const ANY_FRUIT: readonly Kind[] = ['banana', 'orchard', 'berries', 'fruit'];
const CRISP: readonly Kind[] = ['cracker', 'riceCake'];

const withThese = (...parts: Recipe['parts']): Recipe => ({ join: 'with', parts });
const both = (...parts: Recipe['parts']): Recipe => ({ join: 'and', parts });

/** What goes well together, best first. */
const recipes: readonly Recipe[] = [
  both(['banana', 'orchard'], ['nuts']),
  withThese(['bread', 'croissant'], ['cheese'], ['coldCut']),
  withThese(['yoghurt'], ['cereal', 'oats'], ['banana', 'berries']),
  withThese(['bread'], ['nutButter'], ['banana']),
  withThese(['bread', 'croissant'], ['cheese']),
  withThese(['yoghurt'], ['cereal', 'oats', 'bar']),
  withThese(['bread'], ['avocado'], ['egg']),
  withThese(['bread'], ['egg']),
  withThese(['cereal', 'oats'], ['milk'], ['banana', 'berries']),
  withThese(['bread'], ['nutButter']),
  both(['banana'], ['bar']),
  withThese(['bread', 'croissant'], ['coldCut']),
  withThese(['yoghurt'], ['berries', 'banana', 'fruit', 'orchard']),
  withThese(CRISP, ['cheese']),
  withThese(['bread'], ['fish', 'chicken']),
  withThese(['cereal', 'oats'], ['milk']),
  withThese(CRISP, ['nutButter'], ['banana']),
  withThese(['bread'], ['avocado', 'hummus']),
  withThese(CRISP, ['nutButter', 'avocado', 'hummus', 'fish']),
  withThese(['banana', 'orchard'], ['nutButter']),
  withThese(['cheese'], ['quince']),
  withThese(['bread'], ['cheese'], ['tomato', 'jam', 'quince']),
  withThese(['pancake'], ['nutButter', 'honey', 'jam'], ['banana', 'berries']),
  withThese(['pancake'], ['nutButter', 'honey', 'jam', 'banana', 'berries']),
  withThese(['yoghurt'], ['nuts'], ['honey']),
  withThese(['yoghurt'], ['nuts', 'dried', 'honey', 'seeds']),
  withThese(['milk'], ['whey']),
  both(['bar', 'biscuit'], ['milk']),
  both(['cheese'], ['orchard']),
  both(['nuts'], ['dried', 'berries']),
  withThese(['vegetable', 'chips'], ['hummus']),
  withThese(['chips'], ['avocado']),
  both(CRISP, ['nuts']),
  withThese(['bread', 'croissant', ...CRISP], ['butter'], ['jam', 'honey']),
  withThese(['bread', 'croissant', ...CRISP], ['jam', 'quince', 'honey', 'butter']),
  both(['banana', 'berries'], ['milk']),
  both(ANY_FRUIT, ['nuts']),
  both(CRISP, ['milk']),
];

/** Enough to choose from when there are many foods of the same kind. */
const MOST_EACH = 6;

/** Such as each bread with each cheese. */
const combine = (parts: readonly (readonly string[])[]) =>
  parts.reduce<string[][]>((made, names) => made.flatMap((foods) => names.map((name) => [...foods, name])), [[]]).slice(0, MOST_EACH);

const share = (a: SnackIdea, b: SnackIdea) => a.foods.some((name) => b.foods.includes(name));

/** Keeps the order, but puts something different after each idea when it can, for "Show another". */
function mixed(ideas: readonly SnackIdea[]) {
  const left = [...ideas];
  const out: SnackIdea[] = [];
  while (left.length > 0) {
    const last = out.at(-1);
    const next = last ? left.findIndex((idea) => !share(idea, last)) : 0;
    out.push(...left.splice(Math.max(0, next), 1));
  }
  return out;
}

type Stock = Pick<AppData, 'foods' | 'spaceId' | 'learned'>;

const available = ({ foods, spaceId }: Stock) => foods.filter((food) => food.spaceId === spaceId && food.available);

const includes = (names: readonly string[], name: string) => names.some((other) => sameName(other, name));

/** What the AI said goes together, when all of it is here. */
function learnedIdeas(data: Stock): SnackIdea[] {
  const here = available(data);
  return (data.learned?.[data.spaceId]?.together ?? []).flatMap(({ foods, join }) => {
    const names = foods.flatMap((name) => here.find((food) => sameName(food.name, name))?.name ?? []);
    return names.length === foods.length ? [{ id: names.join(' + '), join, foods: names }] : [];
  });
}

/** The first space with foods the AI was never asked about, and everything in it. Foods that ran out count, because they come back. */
export function notAsked({ foods, spaces, learned }: Pick<AppData, 'foods' | 'spaces' | 'learned'>) {
  for (const { id: spaceId } of spaces) {
    const names = foods.filter((food) => food.spaceId === spaceId).map(({ name }) => name);
    const asked = learned?.[spaceId]?.asked ?? [];
    if (names.some((name) => !includes(asked, name))) return { spaceId, foods: names };
  }
  return undefined;
}

/** Every snack that can be made with what is in the current space: foods that go together first, then the ones that are fine on their own. */
export function ideasFor(data: Stock): SnackIdea[] {
  const here = available(data).map((food) => ({ name: food.name, kind: kindOf(food), alone: fineAlone(data, food) }));
  const found = recipes.map(({ join, parts }) =>
    // In the order of the kinds, so the best match comes first.
    combine(parts.map((kinds) => kinds.flatMap((kind) => here.filter((food) => food.kind === kind).map(({ name }) => name)))).map((foods) => ({
      id: foods.join(' + '),
      join,
      foods,
    })),
  );
  // The first of every recipe, then the second of every recipe, and so on.
  const inTurn = Array.from({ length: MOST_EACH }, (_, i) => found.flatMap((ideas) => ideas[i] ?? [])).flat();
  const learned = learnedIdeas(data);
  // One from the rules, then one from the AI.
  const all = Array.from({ length: Math.max(inTurn.length, learned.length) }, (_, i) => [inTurn[i] ?? [], learned[i] ?? []].flat()).flat();
  const key = ({ foods }: SnackIdea) => [...foods].sort().join('|');
  const once = all.filter((idea, i) => all.findIndex((other) => key(other) === key(idea)) === i);
  return [...mixed(once), ...here.filter(({ alone }) => alone).map(({ name }) => ({ id: name, foods: [name] }))];
}

/** Whether there is food here, even if no snack can be made with it. */
export const hasFood = (data: Stock) => available(data).length > 0;

/** People list "Bananas", but eat one. */
const one = (name: string) =>
  name.replace(/(^|\s)(bananas|maçãs|macas|peras|pêras|laranjas|clementinas|tangerinas|kiwis|barras|barritas|iogurtes|croissants|apples|pears|oranges|yoghurts|yogurts|bars)(?=\s|$)/giu, (words) => words.slice(0, -1));

/** "Queijo" becomes "queijo" inside a title, and "BBQ" stays as it is. */
const inside = (name: string) => (/^.\p{Lu}/u.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

/** Such as "Pão com queijo e fiambre", with the names the person gave, in the singular when one is enough. */
export function titleOf({ join, foods }: SnackIdea, words: { with: string; and: string }) {
  const [first = '', ...others] = foods.map(one);
  const rest = others.map(inside);
  return rest.length === 0 ? first : `${first} ${join === 'with' ? words.with : words.and} ${rest.join(` ${words.and} `)}`;
}

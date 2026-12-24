import { suggestLook } from './foodIcons';
import type { AppData, Food } from './types';
import { plain } from './words';

// What each food is, from the words in its name, so "Pão de sementes" is bread and "Queijo flamengo" is cheese.
// The first match wins, so the more precise names come first. Words are in English and Portuguese, without accents.
const known = [
  ['ready', /sandwich|sandes|tosta mista|pizza|burger|hamburguer|pao de queijo|\b(pao|bread|wrap|tostas?|croissant) (com|with) |quiche|croquete|rissol|rissois|empada|sopa|soup|salada|salad|omelet|jerky|smoothie|batido|shake|edamame|tremoco/],
  ['bread', /bolo do caco/],
  ['sweet', /cheesecake|queijada|banana bread|pao de (banana|lo)|arroz doce|rice pudding|barras? de chocolate|chocolate bar|salame de chocolate|(chocolate|gelado|bolo|tarte|cake) de|milk chocolate|gelado|ice cream|pudim|pudding/],
  ['riceCake', /(rice|corn) cake|(bolach|tortit|galet|biscoit)\w* de (arroz|milho)|galetes/],
  ['bar', /\bbars?\b|\bbarr(a|ita|inha)s?\b/],
  ['toast', /\btost(a|inha)s?\b/],
  // "Bolachas" alone is what the setup calls crackers.
  ['cracker', /cracker|agua e sal|bolachas? (salgada|integra)|^bolachas?$|gressino|breadstick/],
  ['biscuit', /bolacha|biscoito|cookie|biscuit/],
  ['nutButter', /nut butter|almond butter|cashew butter|(manteiga|creme) de (amendoi|amendoa|caju|avela)|nutella/],
  ['butter', /\bbutter\b|manteiga|margarin/],
  ['quince', /marmelada|goiabada|quince/],
  ['jam', /\bjam\b|compota|doce de|geleia|marmalade/],
  ['pantry', /condensad|condensed|leite de coco|coconut milk/],
  ['milk', /\bmilk\b|\bleite\b|(bebida|leite) de (aveia|amendoa|soja|arroz)|(oat|almond|soy) drink/],
  ['yoghurt', /yogh?urt|iogurte|skyr|kefir|quark/],
  ['cheese', /cheese|queijo|requeijao|mozzarell?a|mozarela|cheddar|\bbrie\b|camembert|philadelphia|ricott?a|\bfeta\b|babybel/],
  ['croissant', /croissant|brioche/],
  ['pancake', /pancake|panqueca|waffle|crepe/],
  ['chips', /chips|batatas? fritas?|nachos/],
  ['bread', /\bpao\b|\bpaes\b|\bpaezinho|bread|baguete|baguette|bagel|\bwraps?\b|tortilh?l?a|\bpitas?\b|\bbroas?\b|carcaca|papo.?seco|\btoasts?\b|focaccia|ciabatta/],
  ['oats', /\boats?\b|oatmeal|porridge|aveia/],
  ['cereal', /cereal|cereais|granola|muesli|corn ?flakes|flocos/],
  ['whey', /whey|protein powder|proteina em po/],
  ['sweet', /chocolate|\bbolos?\b|\bcakes?\b|donut|doughnut|muffin|queque|gomas|cand(y|ies)|gelatina|pipoca|popcorn/],
  ['coldCut', /\bham\b|fiambre|presunto|salami|salame|chourico|chorizo|mortadela|salpicao|\bpaio\b|\bperu\b|turkey/],
  ['chicken', /frango|chicken/],
  ['fish', /atum|tuna|sardinha|sardine|salmao fumado|smoked salmon|\bpates?\b/],
  ['egg', /\beggs?\b|\bovos?\b/],
  ['avocado', /avocado|abacate|guacamole/],
  ['hummus', /humm?us/],
  ['honey', /\bmel\b|honey|maple/],
  ['tomato', /tomate|tomato/],
  ['vegetable', /carrot|cenoura|cucumber|pepino|celery|\baipo\b/],
  ['banana', /banana/],
  ['dried', /passas|raisin|tamara|\bdates?\b|dried|\w+s? secas?\b|figos? secos?/],
  ['nuts', /peanut|amendoi|amendoa|almond|cashew|\bcajus?\b|\bnoz\b|nozes|\w*nuts?\b|avela|pistac|macadamia|frutos secos|pecan/],
  ['seeds', /semente|seeds?\b/],
  ['berries', /berr(y|ies)|morango|mirtilo|framboesa|amora|cereja|cherr/],
  ['orchard', /\bapples?\b|\bmacas?\b|\bpears?\b|\bperas?\b|grape|\buvas?\b|\bfigs?\b|\bfigos?\b/],
  ['pantry', /macarrao|arroz|\brice\b|massa|pasta|esparguete|spaghetti|noodle|azeite|\boil\b|farinha|flour|acucar|sugar|\bsal\b|\bsalt\b|molho|sauce|ketchup|maionese|mayo|mostarda|mustard|batata|potato|carne|beef|peixe|\bfish\b|salmao|salmon|bacalhau|camarao|shrimp|prawn|alface|lettuce|espinafre|spinach|cebola|onion|\balho\b|garlic|brocolo|broccoli|feijao|\bbeans?\b|\bgrao\b|chickpea|lentil|\bnatas?\b|\bcream\b/],
] as const satisfies readonly (readonly [string, RegExp])[];

export type Kind = (typeof known)[number][0] | 'fruit' | 'drink' | 'unknown';

/** Nobody eats these on their own as a snack, so the app only suggests them with something else. */
const NEEDS_COMPANY: readonly Kind[] = [
  'bread', 'toast', 'cracker', 'riceCake', 'pancake', 'oats', 'cereal', 'cheese', 'coldCut', 'chicken', 'fish', 'avocado', 'hummus', 'tomato',
  'butter', 'nutButter', 'jam', 'quince', 'honey', 'seeds', 'whey', 'pantry', 'drink',
];

/** These fill more than a piece of fruit or a yoghurt. */
const FILLING: readonly Kind[] = ['bread', 'croissant', 'pancake', 'oats', 'egg', 'chicken', 'fish', 'ready'];
/** Too little to count. */
const TRIMMINGS: readonly Kind[] = ['butter', 'jam', 'honey', 'seeds'];

type Named = Pick<Food, 'name' | 'category' | 'suggested'>;

export function kindOf({ name, category, suggested }: Named): Kind {
  const text = plain(name);
  // "Iogurte com morango" is yoghurt. Bread with something is already a snack, and matches as it is.
  const main = known[0][1].test(text) ? text : (text.split(/ (?:com|with) /)[0] ?? text);
  const match = known.find(([, words]) => words.test(main))?.[0];
  if (match) return match;
  const group = category ?? suggested?.category ?? suggestLook(name).category;
  return group === 'fruit' ? 'fruit' : group === 'nuts' ? 'nuts' : group === 'drinks' ? 'drink' : 'unknown';
}

/** Roughly how much there is to eat, because the app knows no quantities: 1 for a banana, 2 with peanuts, 3 for bread with cheese. */
export const sizeOf = (names: readonly string[]) =>
  names.map((name) => kindOf({ name })).reduce((sum, kind) => sum + (FILLING.includes(kind) ? 2 : TRIMMINGS.includes(kind) ? 0 : 1), 0);

/** A lot of energy for their size, which helps to gain weight. */
const RICH: readonly Kind[] = ['nuts', 'nutButter', 'cheese', 'avocado', 'egg', 'ready'];
/** Some energy. Two of these are enough, such as yoghurt with granola. */
const FAIRLY_RICH: readonly Kind[] = [
  'milk', 'yoghurt', 'whey', 'oats', 'cereal', 'bar', 'dried', 'seeds', 'hummus', 'croissant', 'fish', 'biscuit', 'sweet', 'butter',
];

/** Whether these foods have plenty of energy together. A rough guess from what they are: the app never shows or counts calories. */
export const isRich = (names: readonly string[]) =>
  names.map((name) => kindOf({ name })).reduce((sum, kind) => sum + (RICH.includes(kind) ? 2 : FAIRLY_RICH.includes(kind) ? 1 : 0), 0) >= 2;

/** What can be added to a snack for more energy, best first, and the foods it goes with. */
const BOOSTS: readonly (readonly [Kind, readonly Kind[]])[] = [
  ['nuts', ['banana', 'orchard', 'berries', 'fruit', 'dried', 'yoghurt', 'oats', 'cereal', 'bar', 'milk', 'honey', 'seeds']],
  ['nutButter', ['banana', 'orchard', 'bread', 'toast', 'cracker', 'riceCake', 'pancake', 'oats', 'milk', 'jam', 'honey', 'butter']],
  ['cheese', ['bread', 'toast', 'cracker', 'riceCake', 'croissant', 'coldCut', 'egg', 'tomato', 'butter']],
  ['milk', ['banana', 'berries', 'oats', 'cereal', 'bar', 'biscuit', 'bread', 'toast', 'cracker', 'riceCake', 'croissant', 'pancake', 'nuts', 'nutButter', 'jam', 'honey', 'butter', 'coldCut', 'cheese', 'egg']],
];

/** The best of these foods to add to a snack, if any goes with everything in it. */
export function boostOf(snack: readonly string[], others: readonly Named[]) {
  const kinds = snack.map((name) => kindOf({ name }));
  return BOOSTS.filter(([kind, goesWith]) => !kinds.includes(kind) && kinds.every((one) => goesWith.includes(one)))
    .flatMap(([kind]) => others.find((food) => kindOf(food) === kind) ?? [])[0]?.name;
}

/** Foods the app does not know count too: the person added them as something to eat. */
export const standsAlone = (food: Named) => !NEEDS_COMPANY.includes(kindOf(food));

/** Something to spread these on. */
const BASES: Partial<Record<Kind, readonly Kind[]>> = {
  butter: ['bread', 'toast', 'croissant', 'pancake'],
  jam: ['bread', 'toast', 'croissant', 'pancake', 'cracker', 'riceCake', 'yoghurt'],
};

/** In a title these can be made from other foods, such as toast from bread. */
const MADE: readonly Kind[] = ['unknown', 'ready', 'toast', 'pancake', 'fruit', 'drink'];

/** Whether an idea from the AI makes sense: nothing dull on its own, no spread without a base, and no food in the title that is not in the list. */
export function makesSense(foods: readonly Named[], title: string) {
  if (foods.length === 1 && !foods.every(standsAlone)) return false;
  const kinds = foods.map(kindOf);
  const named = title.split(/,| (?:com|e|em) /).map((name) => kindOf({ name }));
  // Only what the title names, because butter can also be there to cook with.
  if (named.some((kind) => BASES[kind] && !BASES[kind].some((base) => kinds.includes(base)))) return false;
  return named.every((kind) => MADE.includes(kind) || kinds.includes(kind));
}

/** The app's own rules decide about foods they know, and the AI about the others. */
export function fineAlone({ learned }: Pick<AppData, 'learned'>, food: Food) {
  const answer = learned?.[food.spaceId];
  const isIn = (names: readonly string[]) => names.some((name) => plain(name) === plain(food.name));
  return answer && kindOf(food) === 'unknown' && isIn(answer.asked) ? isIn(answer.alone) : standsAlone(food);
}

import {
  Apple, Banana, Bean, Beef, Candy, Carrot, Cherry, Citrus, Coffee, Cookie, Croissant, CupSoda, Drumstick, Egg, Fish,
  Grape, IceCreamBowl, Milk, Nut, Package, Popcorn, Salad, Sandwich, Soup, Wheat, type LucideIcon,
} from 'lucide-react';

// The first match wins, so "peanut butter" is a nut and "rice cakes" are not cake. Words are in English and Portuguese.
const icons: readonly [RegExp, LucideIcon][] = [
  [/banana/, Banana],
  [/hummus|chickpea|bean|cashew|edamame|feij|grao|caju/, Bean],
  [/nut|almond|pistachio|amendo|amendoa|noz|nozes|avela/, Nut],
  [/granola|oat|cereal|muesli|rice|bar\b|bars\b|aveia|arroz|barra/, Wheat],
  [/yogh?urt|skyr|pudding|ice cream|iogurte|gelado|pudim/, IceCreamBowl],
  [/milk|kefir|leite/, Milk],
  [/juice|smoothie|shake|sumo|batido/, CupSoda],
  [/coffee|tea\b|cafe|cha\b/, Coffee],
  [/orange|clementine|tangerine|mandarin|lemon|laranja|tangerina|limao/, Citrus],
  [/grape|raisin|\buvas?\b|passas/, Grape],
  [/berr|cherr|plum|dates?\b|figs?\b|morango|mirtilo|cereja|ameixa|tamara|figo/, Cherry],
  [/apple|pear|peach|mango|kiwi|fruit|maca|\bpera|pessego|manga|fruta/, Apple],
  [/egg|\bovos?\b/, Egg],
  [/tuna|fish|salmon|sardine|atum|peixe|salmao|sardinha/, Fish],
  [/chicken|turkey|frango|peru/, Drumstick],
  [/ham\b|beef|jerky|meat|fiambre|presunto|carne/, Beef],
  [/croissant|pastry|muffin/, Croissant],
  [/bread|toast|sandwich|bagel|wrap|\bpao|tosta|sandes/, Sandwich],
  [/cracker|cookie|biscuit|bolacha|biscoito/, Cookie],
  [/chocolate|sweet|cand|doce/, Candy],
  [/popcorn|pipoca/, Popcorn],
  [/soup|sopa/, Soup],
  [/carrot|cenoura/, Carrot],
  [/salad|vegetable|cucumber|tomato|salada|legume|pepino|tomate/, Salad],
];

/** A picture for a food, from the words in its name. Foods it does not know get a box. */
export function foodIcon(name: string): LucideIcon {
  const plain = name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return icons.find(([words]) => words.test(plain))?.[1] ?? Package;
}

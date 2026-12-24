import {
  Apple, Avocado, Banana, Bean, Beef, Broccoli, CakeSlice, Candy, Carrot, Cheese, Cherry, Citrus, Coffee, Cookie, CookingPot, Croissant, CupSoda,
  Donut, Drumstick, Egg, EggFried, Fish, GlassWater, Grape, Ham, Hamburger, IceCreamBowl, IceCreamCone, LeafyGreen, Lollipop, Milk, Nut, Package, Pizza, Popcorn, Salad, Sandwich, Shrimp, Soup,
  Wheat, type LucideIcon,
} from 'lucide-react';
import type { CategoryPreset, Food } from './types';
import { plain } from './words';

/** Every picture a food can have. The keys are saved, so they cannot change. */
export const foodIcons = {
  banana: Banana, apple: Apple, citrus: Citrus, grape: Grape, cherry: Cherry, avocado: Avocado,
  nut: Nut, bean: Bean, wheat: Wheat, sandwich: Sandwich, croissant: Croissant, pizza: Pizza, hamburger: Hamburger,
  milk: Milk, yoghurt: IceCreamBowl, cheese: Cheese, egg: Egg, friedEgg: EggFried, ham: Ham, drumstick: Drumstick, beef: Beef, fish: Fish, shrimp: Shrimp,
  carrot: Carrot, broccoli: Broccoli, leaf: LeafyGreen, salad: Salad, soup: Soup, pot: CookingPot,
  water: GlassWater, juice: CupSoda, coffee: Coffee,
  cookie: Cookie, cake: CakeSlice, donut: Donut, iceCream: IceCreamCone, lollipop: Lollipop, candy: Candy, popcorn: Popcorn, box: Package,
} satisfies Record<string, LucideIcon>;

export type FoodIconId = keyof typeof foodIcons;
export const foodIconIds = Object.keys(foodIcons) as FoodIconId[];

// The first match wins, so "peanut butter" is a nut and "rice cakes" are not cake. Words are in English and Portuguese.
const known: readonly [RegExp, FoodIconId, CategoryPreset][] = [
  [/dou?gh?nut|donut/, 'donut', 'sweets'],
  [/\bbolos?\b/, 'cake', 'sweets'],
  [/banana/, 'banana', 'fruit'],
  [/cashew|caju/, 'bean', 'nuts'],
  [/humm?us|chickpea|bean|edamame|lentil|feij|grao|lentilha/, 'bean', 'vegetables'],
  [/nut|almond|pistachio|macadamia|amendo|amendoa|noz|nozes|avela/, 'nut', 'nuts'],
  [/granola|oat|cereal|muesli|rice|bar\b|bars\b|aveia|arroz|barra/, 'wheat', 'grains'],
  [/yogh?urt|skyr|iogurte/, 'yoghurt', 'dairy'],
  [/ice cream|gelado/, 'iceCream', 'sweets'],
  [/pudding|pudim/, 'yoghurt', 'sweets'],
  [/milk|kefir|leite/, 'milk', 'dairy'],
  [/cheese|queijo|requeijao/, 'cheese', 'dairy'],
  [/juice|smoothie|shake|sumo|batido/, 'juice', 'drinks'],
  [/coffee|tea\b|cafe|cha\b/, 'coffee', 'drinks'],
  [/avocado|guacamole|abacate/, 'avocado', 'fruit'],
  [/orange|clementin|tangerine|mandarin|lemon|laranja|tangerina|limao/, 'citrus', 'fruit'],
  [/grape|raisin|\buvas?\b|passas/, 'grape', 'fruit'],
  [/berr|cherr|plum|dates?\b|figs?\b|morango|mirtilo|cereja|ameixa|tamara|figo/, 'cherry', 'fruit'],
  [/apple|pear|peach|mango|kiwi|melon|fruit|\bmacas?\b|\bpera|pessego|manga|melao|melancia|\bananas\b|fruta/, 'apple', 'fruit'],
  [/egg|\bovos?\b/, 'egg', 'protein'],
  [/shrimp|prawn|camarao|gambas?\b/, 'shrimp', 'protein'],
  [/tuna|fish|salmon|sardine|atum|peixe|salmao|sardinha/, 'fish', 'protein'],
  [/chicken|turkey|frango|peru/, 'drumstick', 'protein'],
  [/ham\b|fiambre|presunto/, 'ham', 'protein'],
  [/beef|jerky|meat|carne/, 'beef', 'protein'],
  [/burger/, 'hamburger', 'protein'],
  [/lollipop|chupa/, 'lollipop', 'sweets'],
  [/lettuce|spinach|alface|espinafre/, 'leaf', 'vegetables'],
  [/pasta|noodle|\bmassa|macarrao/, 'pot', 'grains'],
  [/pizza/, 'pizza', 'grains'],
  [/croissant|pastry|muffin/, 'croissant', 'sweets'],
  [/bread|toast|sandwich|bagel|wrap|\bpao|tosta|sandes/, 'sandwich', 'grains'],
  [/cracker|bolacha/, 'cookie', 'grains'],
  [/cookie|biscuit|biscoito/, 'cookie', 'sweets'],
  [/chocolate|sweet|cand|doce/, 'candy', 'sweets'],
  [/popcorn|pipoca/, 'popcorn', 'sweets'],
  [/soup|sopa/, 'soup', 'vegetables'],
  [/carrot|cenoura/, 'carrot', 'vegetables'],
  [/broccoli|brocolos/, 'broccoli', 'vegetables'],
  [/salad|vegetable|cucumber|tomato|salada|legume|pepino|tomate/, 'salad', 'vegetables'],
  [/\bcake|tart\b|tarte/, 'cake', 'sweets'],
  [/water|\bagua/, 'water', 'drinks'],
];

/** A quick guess from the words in a name, until the AI answers or without internet. Foods it does not know get a box, under "Other". */
export function suggestLook(name: string): { icon: FoodIconId; category: CategoryPreset } {
  const match = known.find(([words]) => words.test(plain(name)));
  return match ? { icon: match[1], category: match[2] } : { icon: 'box', category: 'other' };
}

export const isIcon = (id: string | undefined): id is FoodIconId => id !== undefined && Object.hasOwn(foodIcons, id);

type Named = Pick<Food, 'name' | 'icon' | 'suggested'>;

export const foodIconId = ({ name, icon, suggested }: Named) => [icon, suggested?.icon].find(isIcon) ?? suggestLook(name).icon;

/** The picture the person chose, the one the AI picked, or a guess from the name. */
export const foodIcon = (food: Named): LucideIcon => foodIcons[foodIconId(food)];

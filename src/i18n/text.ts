// Dates, numbers and sentences in the current language. Components that use these also call useTranslation,
// so they show the new language as soon as it changes.
import { parseDay } from '../data/dates';
import type { Area, Category, Drink, SnackIdea, Space } from '../data/types';
import { currentLanguage, i18n } from './index';

const locale = () => (currentLanguage() === 'pt' ? 'pt-PT' : 'en-GB');

export const formatDay = (day: string) => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(parseDay(day));

/** Such as "21–27 Dec". */
export function formatWeek(days: readonly string[]) {
  const [first = '', last = first] = [days[0], days.at(-1)];
  return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).formatRange(parseDay(first), parseDay(last));
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const weekdayName = (day: string) => capital(new Intl.DateTimeFormat(locale(), { weekday: 'long' }).format(parseDay(day)));

/** Such as "Wed" or "Qua". */
export const weekdayShort = (day: string) => weekdayName(day).slice(0, 3);

const number = (value: number, least: number, most: number) =>
  new Intl.NumberFormat(locale(), { minimumFractionDigits: least, maximumFractionDigits: most }).format(value);

/** 1250 becomes "1.25" or "1,25". */
export const litres = (ml: number) => number(ml / 1000, 0, 2);

/** 70 becomes "70.0" or "70,0". */
export const kilos = (kg: number) => number(kg, 1, 1);

export const listText = (items: readonly string[]) => new Intl.ListFormat(locale()).format(items);

/** Such as "2 glasses and 1 bottle". */
export function drinksText(drinks: readonly Drink[]) {
  const count = (kind: Drink['kind']) => drinks.filter((drink) => drink.kind === kind).length;
  const glasses = count('glass');
  const bottles = count('bottle');
  const parts = [
    ...(glasses > 0 ? [i18n.t('water.glasses', { count: glasses })] : []),
    ...(bottles > 0 ? [i18n.t('water.bottles', { count: bottles })] : []),
  ];
  return parts.length > 0 ? listText(parts) : i18n.t('water.nothing');
}

/** Spaces the app named itself follow the language. The ones people named keep their name. */
export const spaceName = ({ name, preset }: Space) => (preset ? i18n.t(`places.${preset}.name`) : name);

/** The same for areas to train. */
export const areaName = ({ name, preset }: Area) => (preset ? i18n.t(`areas.${preset}`) : name);

/** The same for food categories. */
export const categoryName = ({ name, preset }: Category) => (preset ? i18n.t(`categories.${preset}`) : name);

/** Completes a sentence, such as "at the office". */
export const placeText = (space: Space) =>
  space.preset ? i18n.t(`places.${space.preset}.at`) : i18n.t('places.other', { name: space.name });

/** Foods suggested on their own keep the name the person gave them. */
export const ideaTitle = ({ pairing, foods }: SnackIdea) => (pairing ? i18n.t(`ideas.${pairing}`) : (foods[0] ?? ''));

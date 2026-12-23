import { afterEach, describe, expect, it } from 'vitest';
import { en } from './en';
import { i18n } from './index';
import { pt } from './pt';
import { drinksText, formatDay, ideaTitle, kilos, litres, placeText, spaceName, weekdayShort } from './text';

const glass = { kind: 'glass', ml: 250 } as const;
const bottle = { kind: 'bottle', ml: 750 } as const;
const inBoth = async <T>(read: () => T) => {
  await i18n.changeLanguage('en');
  const english = read();
  await i18n.changeLanguage('pt');
  return [english, read()];
};
afterEach(() => i18n.changeLanguage('en'));

/** Every text with its key, such as ["tabs.today", "Today"]. */
const flat = (texts: object, path = ''): [string, string][] =>
  Object.entries(texts).flatMap(([key, value]: [string, unknown]) =>
    typeof value === 'string' ? [[path + key, value] as [string, string]] : flat(value as object, `${path}${key}.`),
  );

describe('languages', () => {
  it('use the same values in every text', () => {
    const values = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort();
    const portuguese = new Map(flat(pt));
    expect(portuguese.size).toBe(flat(en).length);
    for (const [key, text] of flat(en)) expect([key, values(portuguese.get(key) ?? '')]).toEqual([key, values(text)]);
  });

  it('say what was drunk', async () => {
    const drinks = [[], [glass], [bottle, bottle], [glass, bottle, glass]];
    expect(await inBoth(() => drinks.map(drinksText))).toEqual([
      ['Nothing yet', '1 glass', '2 bottles', '2 glasses and 1 bottle'],
      ['Ainda nada', '1 copo', '2 garrafas', '2 copos e 1 garrafa'],
    ]);
  });

  it('count foods, also when there are none', async () => {
    const count = (n: number) => i18n.t('spaces.foodsHere', { count: n, place: placeText({ id: 'x', name: 'Home', preset: 'home' }) });
    expect(await inBoth(() => [0, 1, 2].map(count))).toEqual([
      ['No foods at home', '1 food at home', '2 foods at home'],
      ['Nenhum alimento em casa', '1 alimento em casa', '2 alimentos em casa'],
    ]);
  });

  it('write numbers and dates', async () => {
    expect(await inBoth(() => [litres(1500), litres(330), litres(0), kilos(70), weekdayShort('2026-12-23')])).toEqual([
      ['1.5', '0.33', '0', '70.0', 'Wed'],
      ['1,5', '0,33', '0', '70,0', 'Qua'],
    ]);
    expect(await inBoth(() => formatDay('2026-12-23').includes('23'))).toEqual([true, true]);
  });

  it('only translate names the app gave', async () => {
    const names = () => [spaceName({ id: 'a', name: 'Home', preset: 'home' }), spaceName({ id: 'b', name: 'Gym' }), ideaTitle({ id: 'Dates', foods: ['Dates'] })];
    expect(await inBoth(names)).toEqual([['Home', 'Gym', 'Dates'], ['Casa', 'Gym', 'Dates']]);
  });
});

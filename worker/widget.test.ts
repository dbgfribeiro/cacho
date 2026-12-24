import { describe, expect, it } from 'vitest';
import { sampleData } from '../src/data/sample';
import { widgetContent } from './widget';

const DAY = '2026-12-24';
const at = (time: string) => Date.parse(`${DAY}T${time}:00Z`);
const show = (time: string, language: 'en' | 'pt' = 'en', data = sampleData(DAY)) => widgetContent(data, 'Europe/Lisbon', language, at(time));

describe('the widget', () => {
  it('shows the next snack and the water, in both languages', () => {
    const english = show('14:00');
    expect(english).toMatchObject({
      day: DAY, label: 'Afternoon snack', time: '16:30', path: '/snacks/afternoon',
      water: { title: 'Water', total: '0.75 L', goal: 'of 1.5 L', glasses: [1, 1, 1, 0, 0, 0] },
    });
    expect(english.title).not.toBe('');
    expect(show('14:00', 'pt')).toMatchObject({ label: 'Lanche da tarde', water: { total: '0,75 L', goal: 'de 1,5 L' } });
  });

  it('shows the next meal, and then tomorrow, when no snack is left', () => {
    const data = sampleData(DAY);
    const eaten = { ...data, snacks: data.snacks.map((snack) => ({ ...snack, eaten: true })) };
    expect(show('17:00', 'pt', eaten)).toMatchObject({ label: 'Jantar', time: '20:00', title: 'Lanches feitos', path: '/' });
    const night = show('22:00', 'pt', eaten);
    expect([night.label, night.time, night.title]).toEqual(['Próximo lanche amanhã às 10:30', undefined, 'Bom descanso']);
  });

  it('starts a new day in the time zone of the phone, before the app is opened', () => {
    const next = widgetContent(sampleData(DAY), 'Asia/Tokyo', 'en', at('16:00'));
    expect(next).toMatchObject({ day: '2026-12-25', label: 'Morning snack', water: { total: '0 L' } });
  });

  it('has something to say before the setup', () => {
    const start = { day: DAY, label: 'Cacho', title: 'Open Cacho to get started', path: '/' };
    expect(widgetContent(undefined, 'Europe/Lisbon', 'en', at('14:00'))).toEqual(start);
    expect(show('14:00', 'en', { ...sampleData(DAY), needsSetup: true })).toEqual(start);
  });
});

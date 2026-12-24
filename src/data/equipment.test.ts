import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { cannotHeat, equipmentOf, reallyUsed, type Equipment } from './equipment';
import { sampleData } from './sample';

const data = sampleData('2026-12-24');
const inSpace = (state: typeof data, id: string) => equipmentOf(state.spaces.find((space) => space.id === id) ?? {});

describe('equipment', () => {
  it('starts with the usual things at home, and nothing in other spaces', () => {
    expect(inSpace(data, 'home')).toEqual(['stove', 'microwave', 'toaster']);
    expect(inSpace(data, 'office')).toEqual([]);
  });

  it('changes in one space only, and can be empty at home', () => {
    const changed = reducer(data, { type: 'setEquipment', id: 'office', equipment: ['microwave'] });
    expect(inSpace(changed, 'office')).toEqual(['microwave']);
    expect(inSpace(changed, 'home')).toEqual(inSpace(data, 'home'));
    expect(inSpace(reducer(data, { type: 'setEquipment', id: 'home', equipment: [] }), 'home')).toEqual([]);
  });

  it('stays when the space gets another name', () => {
    expect(inSpace(reducer(data, { type: 'renameSpace', id: 'home', name: 'Flat' }), 'home')).toEqual(['stove', 'microwave', 'toaster']);
  });
});

describe('the equipment a recipe really uses', () => {
  const all: readonly Equipment[] = ['stove', 'toaster', 'blender'];

  it.each<[string, string[], string, Equipment[]]>([
    ['Maçã com pistáchios', ['Maçãs', 'Pistáchios'], 'Corta a maçã e come com os pistáchios.', []],
    ['Pão com queijo', ['Pão', 'Queijo'], 'Corta o pão e põe o queijo por cima.', []],
    ['Tostas com queijo', ['Tostas', 'Queijo'], 'Põe o queijo nas tostas.', []],
    ['Torradas com manteiga', ['Pão', 'Manteiga'], 'Torra o pão e barra com manteiga.', ['toaster']],
    ['Torradas com ovo mexido', ['Pão', 'Ovos'], 'Torra o pão. Mexe os ovos em lume brando e põe-nos por cima.', ['stove', 'toaster']],
    ['Ovos com queijo', ['Ovos', 'Queijo'], 'Junta os ovos e o queijo e mexe até ficarem prontos.', ['stove']],
    ['Papas de aveia', ['Aveia', 'Leite'], 'Coze a aveia no leite.', ['stove']],
    ['Batido de banana', ['Bananas', 'Leite'], 'Junta tudo e mistura bem.', ['blender']],
  ])('%s', (title, foods, steps, expected) => {
    expect(reallyUsed(all, foods, title, steps)).toEqual(expected);
  });

  it('stays as it is without steps, and for equipment nobody checks', () => {
    expect(reallyUsed(all, ['Pão'], 'Pão', '')).toEqual(all);
    expect(reallyUsed(['oven', 'sandwichPress'], ['Pão'], 'Pão', 'Corta o pão.')).toEqual(['oven', 'sandwichPress']);
  });
});

describe('heat with nothing to make it', () => {
  it.each([
    'Cozinha os ovos em água. Corta o pão e põe o ovo por cima.', 'Coze os ovos.', 'Cozze os ovos na água.', 'Mexe os ovos e põe-nos no pão.',
    'Torra o pão e barra com manteiga.', 'Aquece o leite.', 'Põe tudo no micro-ondas.', 'Faz a tapioca na frigideira.',
  ])('is noticed in "%s"', (steps) => {
    expect(cannotHeat([], steps)).toBe(true);
    expect(cannotHeat(['blender'], steps)).toBe(true);
    expect(cannotHeat(['stove'], steps)).toBe(false);
  });

  it.each(['', 'Corta o pão e o ovo cozido. Junta tudo.', 'Põe o queijo na tosta.', 'Mexe o iogurte com a granola.', 'Junta as batatas fritas ao húmus.', 'Barra as torradas com compota.', 'Corta a massa.'])(
    'is not seen in "%s"',
    (steps) => {
      expect(cannotHeat([], steps)).toBe(false);
    },
  );
});

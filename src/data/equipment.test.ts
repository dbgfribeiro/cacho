import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { equipmentOf } from './equipment';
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

import { BicepsFlexed, Dumbbell, Footprints, WavesLadder } from 'lucide-react';
import { expect, it } from 'vitest';
import { areaIcon } from './icons';

it('finds a picture for workouts in English and Portuguese', () => {
  const names = ['Natação', 'Swimming', 'Caminhada', 'Braços', 'Arms', 'Peito', 'Something else'];
  expect(names.map((name) => areaIcon({ name }))).toEqual([WavesLadder, WavesLadder, Footprints, BicepsFlexed, BicepsFlexed, Dumbbell, Dumbbell]);
});

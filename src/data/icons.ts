import {
  BicepsFlexed, Bike, Dumbbell, Flower2, Footprints, HeartPulse, Mountain, PersonStanding, Timer, Volleyball, WavesLadder, type LucideIcon,
} from 'lucide-react';
import type { Area } from './types';
import { plain } from './words';

// The first match wins. Words are in English and Portuguese, without accents or capitals.
const training: readonly [RegExp, LucideIcon][] = [
  [/swim|natacao|piscina|pool|hidro/, WavesLadder],
  [/bike|bicycl|cycl|spinning|bicicleta|ciclismo/, Bike],
  [/hik|climb|trilho|escalada|montanh/, Mountain],
  [/walk|caminha|\bandar\b|passeio/, Footprints],
  [/\brun|jog|corrida|correr/, Timer],
  [/yoga|ioga|pilates|stretch|alongament/, Flower2],
  [/ball|padel|tennis|tenis|futebol|futsal|basquete|andebol|volei/, Volleyball],
  [/cardio|hiit/, HeartPulse],
  [/\barms?\b|biceps|triceps|braco/, BicepsFlexed],
  [/\blegs?\b|glute|perna/, PersonStanding],
];

/** A picture for something to train, from the words in its name. The rest get a dumbbell. */
export const areaIcon = ({ name }: Pick<Area, 'name'>): LucideIcon => training.find(([words]) => words.test(plain(name)))?.[1] ?? Dumbbell;

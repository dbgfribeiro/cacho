import { Blender, Coffee, CookingPot, createLucideIcon, Flame, Microwave, Sandwich, Wind, type LucideIcon } from 'lucide-react';
import type { Equipment } from '../data/equipment';

/** Lucide has no toaster, so this one is drawn in the same style. */
const Toaster = createLucideIcon('toaster', [
  ['path', { d: 'M7 10V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4', key: 'bread' }],
  ['rect', { x: '3', y: '10', width: '18', height: '9', rx: '2', key: 'body' }],
  ['path', { d: 'M7 14.5h6', key: 'line' }],
  ['path', { d: 'M17 14.5h.01', key: 'button' }],
  ['path', { d: 'M6 19v2', key: 'left' }],
  ['path', { d: 'M18 19v2', key: 'right' }],
]);

export const equipmentIcons: Record<Equipment, LucideIcon> = {
  stove: CookingPot,
  microwave: Microwave,
  toaster: Toaster,
  sandwichPress: Sandwich,
  blender: Blender,
  oven: Flame,
  airFryer: Wind,
  kettle: Coffee,
};

import { useSyncExternalStore } from 'react';
import { readChoice, saveChoice } from './device';

export const themes = ['auto', 'light', 'dark'] as const;
/** `auto` follows the phone. */
export type ThemeChoice = (typeof themes)[number];

const phone = matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set<() => void>();

const saved = readChoice('theme');
let choice: ThemeChoice = themes.find((theme) => theme === saved) ?? 'auto';

const shown = () => (choice === 'auto' ? (phone.matches ? 'dark' : 'light') : choice);

/** The colours in _tokens.scss follow this attribute. index.html sets it first, so the app never flashes white. */
function apply() {
  const root = document.documentElement;
  // Colours change at once. If they animate, buttons can keep the old colour for a while.
  root.dataset.changingTheme = '';
  root.dataset.theme = shown();
  getComputedStyle(root).getPropertyValue('color');
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.changingTheme));
  for (const listener of listeners) listener();
}
phone.addEventListener('change', apply);
apply();

export function chooseTheme(next: ThemeChoice) {
  choice = next;
  saveChoice('theme', next);
  apply();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** `choice` is what the person picked. `shown` is what is on screen, always light or dark. */
export const useTheme = () => ({
  choice: useSyncExternalStore(subscribe, () => choice),
  shown: useSyncExternalStore(subscribe, shown),
});

import { useTheme } from '../state/theme';

/** Colours the iPhone's status bar like the top of the screen. Same values as --cover in _tokens.scss. */
export function CoverColour() {
  const { shown } = useTheme();
  return <meta name="theme-color" content={shown === 'dark' ? '#33240f' : '#ffd60a'} />;
}

import type { ReactNode } from 'react';
import { CoverColour } from '../components/CoverColour';
import { Peel } from '../components/Peel';
import logo from '../logo.svg';
import darkLogo from '../logo-dark.svg';
import { useTheme } from '../state/theme';
import styles from './StartScreen.module.scss';

/** The logo, a title and what to do before the app opens. Without content, only the logo shows. */
export function StartScreen({ title, children }: { title: string; children?: ReactNode }) {
  const { shown: theme } = useTheme();
  return (
    <main className={styles.screen}>
      <title>{title === 'Cacho' ? title : `${title} · Cacho`}</title>
      <CoverColour />
      <div className={styles.cover}>
        <Peel shape="short" />
        <img src={theme === 'dark' ? darkLogo : logo} alt="Cacho" className={styles.logo} />
      </div>
      {children && (
        <div className={styles.content}>
          <h1>{title}</h1>
          {children}
        </div>
      )}
    </main>
  );
}

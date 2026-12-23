import type { ReactNode } from 'react';
import { Peel } from '../components/Peel';
import logo from '../logo.svg';
import styles from './StartScreen.module.scss';

/** The logo, a title and what to do before the app opens. Without content, only the logo shows. */
export function StartScreen({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className={styles.screen}>
      <title>{title === 'Cacho' ? title : `${title} · Cacho`}</title>
      <meta name="theme-color" content="#ffd60a" />
      <div className={styles.cover}>
        <Peel shape="short" />
        <img src={logo} alt="Cacho" className={styles.logo} />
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

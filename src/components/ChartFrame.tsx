import type { ReactNode } from 'react';
import styles from './ChartFrame.module.scss';

/** Sets the chart's text style, and gives VoiceOver one sentence instead of every shape. */
export function ChartFrame({ description, children }: { description: string; children: ReactNode }) {
  return (
    <figure className={styles.frame} role="img" aria-label={description}>
      {children}
    </figure>
  );
}

/** The small label Recharts shows for the point under a finger. */
export function ChartNote({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

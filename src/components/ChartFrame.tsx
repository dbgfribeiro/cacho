import type { ReactNode } from 'react';
import styles from './ChartFrame.module.scss';

/** Sets the chart's text style, and gives VoiceOver one sentence instead of every shape. */
export function ChartFrame({ description, onAccent = false, children }: { description: string; onAccent?: boolean; children: ReactNode }) {
  return (
    <figure className={[styles.frame, onAccent && styles.onAccent].filter(Boolean).join(' ')} role="img" aria-label={description}>
      {children}
    </figure>
  );
}

/** The small label Recharts shows for the point under a finger. */
export function ChartNote({ children }: { children: ReactNode }) {
  return <p className={styles.note}>{children}</p>;
}

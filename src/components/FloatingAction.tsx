import type { ReactNode } from 'react';
import styles from './FloatingAction.module.scss';

/** Keeps the main button above the tab bar while the list scrolls. */
export function FloatingAction({ children }: { children: ReactNode }) {
  return (
    <>
      <div className={styles.space} />
      <div className={styles.action}>{children}</div>
    </>
  );
}

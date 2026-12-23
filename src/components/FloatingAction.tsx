import type { ReactNode } from 'react';
import styles from './FloatingAction.module.scss';

/** Keeps the main button above the tab bar while the list scrolls. With `row`, a second, narrower button sits beside it. */
export function FloatingAction({ row = false, children }: { row?: boolean; children: ReactNode }) {
  return (
    <>
      <div className={styles.space} />
      <div className={[styles.action, row && styles.row].filter(Boolean).join(' ')}>{children}</div>
    </>
  );
}

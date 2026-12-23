import type { ReactNode } from 'react';
import styles from './Widget.module.scss';

interface WidgetProps {
  title: string;
  /** How it is going, such as "0.75 of 1.5 L". Read out when it changes. */
  status: string;
  /** A small button on the right. */
  action?: ReactNode;
  /** Drawn behind everything else. */
  background?: ReactNode;
  children: ReactNode;
}

export function Widget({ title, status, action, background, children }: WidgetProps) {
  return (
    <section className={styles.widget} aria-label={title}>
      {background}
      <div className={styles.top}>
        <div>
          <h3>{title}</h3>
          <p aria-live="polite">{status}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

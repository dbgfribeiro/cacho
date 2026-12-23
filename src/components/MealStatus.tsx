import { Check, Clock } from 'lucide-react';
import styles from './MealStatus.module.scss';

type MealStatusProps = { status: 'eaten' | 'no-answer' } | { status: 'moved'; time: string };

export function MealStatus(props: MealStatusProps) {
  switch (props.status) {
    case 'eaten':
      return (
        <span className={[styles.status, styles.eaten].join(' ')}>
          <Check size={16} aria-hidden />
          Eaten
        </span>
      );
    case 'moved':
      return (
        <span className={styles.status}>
          <Clock size={16} aria-hidden />
          Again at {props.time}
        </span>
      );
    case 'no-answer':
      return <span className={styles.status}>No answer</span>;
  }
}

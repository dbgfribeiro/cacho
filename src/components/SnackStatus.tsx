import { Check, Clock } from 'lucide-react';
import styles from './SnackStatus.module.scss';

type SnackStatusProps = { status: 'eaten' | 'no-answer' } | { status: 'moved'; time: string };

export function SnackStatus(props: SnackStatusProps) {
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

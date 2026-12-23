import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './Message.module.scss';

interface MessageProps {
  children: ReactNode;
  failed?: boolean;
}

export function Message({ children, failed = false }: MessageProps) {
  return (
    <div role={failed ? 'alert' : 'status'} className={[styles.message, failed && styles.failed].filter(Boolean).join(' ')}>
      {failed && <CircleAlert aria-hidden />}
      {children}
    </div>
  );
}

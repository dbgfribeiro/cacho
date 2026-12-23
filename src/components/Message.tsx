import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './Message.module.scss';

interface MessageProps {
  children: ReactNode;
  failed?: boolean;
  /** Set to false when it stays on screen, so VoiceOver does not repeat it on every page. */
  announce?: boolean;
}

export function Message({ children, failed = false, announce = true }: MessageProps) {
  return (
    <div role={announce ? (failed ? 'alert' : 'status') : undefined} className={[styles.message, failed && styles.failed].filter(Boolean).join(' ')}>
      {failed && <CircleAlert aria-hidden />}
      {children}
    </div>
  );
}

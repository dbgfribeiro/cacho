import { X } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from './Button';
import { IconButton } from './IconButton';
import styles from './Tip.module.scss';

interface TipProps {
  text: string;
  /** What the button says, and where it goes or what it does. Leave both out when there is only something to read. */
  action?: string;
  to?: string | (() => void);
  /** Leave it out when the tip goes away by itself. */
  close?: { label: string; onClose: () => void };
}

/** One thing to set up or to know. */
export function Tip({ text, action, to, close }: TipProps) {
  const navigate = useNavigate();
  return (
    <section className={[styles.tip, !action && styles.plain].filter(Boolean).join(' ')} aria-label={action ?? text}>
      <p>{text}</p>
      {close && <IconButton icon={X} label={close.label} onClick={close.onClose} />}
      {action && to && (
        <Button
          kind="soft"
          onClick={() => {
            if (typeof to === 'string') void navigate(to);
            else to();
          }}
        >
          {action}
        </Button>
      )}
    </section>
  );
}

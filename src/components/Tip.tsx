import { X } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from './Button';
import { IconButton } from './IconButton';
import styles from './Tip.module.scss';

interface TipProps {
  text: string;
  /** What the button says, and where it goes. */
  action: string;
  to: string;
  /** Leave it out when the tip goes away by itself. */
  close?: { label: string; onClose: () => void };
}

/** One thing to set up, on Today. */
export function Tip({ text, action, to, close }: TipProps) {
  const navigate = useNavigate();
  return (
    <section className={styles.tip} aria-label={action}>
      <p>{text}</p>
      {close && <IconButton icon={X} label={close.label} onClick={close.onClose} />}
      <Button kind="soft" onClick={() => void navigate(to)}>
        {action}
      </Button>
    </section>
  );
}

import type { LucideIcon } from 'lucide-react';
import styles from './Badge.module.scss';

interface BadgeProps {
  icon: LucideIcon;
  /** `soft`: pale yellow. `strong`: yellow, for what comes next. `done`: dark. `quiet`: grey, for what is not in play. */
  tone?: 'soft' | 'strong' | 'done' | 'quiet';
  large?: boolean;
  className?: string;
}

/** A round picture next to a name. The name says the same, so VoiceOver skips it. */
export function Badge({ icon: Icon, tone = 'soft', large = false, className }: BadgeProps) {
  return (
    <span className={[styles.badge, styles[tone], large && styles.large, className].filter(Boolean).join(' ')} aria-hidden>
      <Icon />
    </span>
  );
}

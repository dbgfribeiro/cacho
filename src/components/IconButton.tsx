import { IconButton as RadixIconButton } from '@radix-ui/themes';
import { CircleAlert, type LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import styles from './IconButton.module.scss';

interface IconButtonProps
  extends Omit<ComponentProps<typeof RadixIconButton>, 'variant' | 'color' | 'size' | 'radius' | 'children' | 'aria-label'> {
  icon: LucideIcon;
  /** Read out by VoiceOver. Say what the button does. */
  label: string;
  floating?: boolean;
  failed?: boolean;
}

export function IconButton({ icon: Icon, label, floating = false, failed = false, className = '', ...props }: IconButtonProps) {
  const classes = [styles.button, floating && styles.floating, failed && styles.failed, className];
  return (
    <RadixIconButton type="button" radius="full" aria-label={label} className={classes.filter(Boolean).join(' ')} {...props}>
      {failed ? <CircleAlert aria-hidden /> : <Icon aria-hidden />}
    </RadixIconButton>
  );
}

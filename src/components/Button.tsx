import { Button as RadixButton } from '@radix-ui/themes';
import { CircleAlert } from 'lucide-react';
import type { ComponentProps } from 'react';
import styles from './Button.module.scss';

interface ButtonProps extends Omit<ComponentProps<typeof RadixButton>, 'variant' | 'color' | 'size' | 'radius'> {
  /** `primary`: one per screen. `soft`: on white. `glass`: floating over content. `danger`: removes something. */
  kind?: 'primary' | 'soft' | 'glass' | 'danger';
  /** For a button next to a heading. */
  small?: boolean;
  /** Set when the button floats, so a primary button turns into dark glass. */
  floating?: boolean;
  /** The last try failed. Change the label too, for example to "Try again". */
  failed?: boolean;
}

export function Button({ kind = 'primary', small = false, floating = false, failed = false, className = '', children, ...props }: ButtonProps) {
  const classes = [styles.button, styles[kind], small && styles.small, floating && styles.floating, failed && styles.failed, className];
  return (
    <RadixButton type="button" radius="full" className={classes.filter(Boolean).join(' ')} {...props}>
      {failed && <CircleAlert aria-hidden />}
      {children}
    </RadixButton>
  );
}

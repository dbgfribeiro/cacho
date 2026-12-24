import { Theme } from '@radix-ui/themes';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './IconButton';
import styles from './Sheet.module.scss';

interface SheetProps {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Starts fresh every time the sheet opens. */
  children: ReactNode;
}

/** A panel that slides up from the bottom for one quick choice. */
export function Sheet({ title, open, onOpenChange, children }: SheetProps) {
  const { t } = useTranslation();
  const opener = useRef<Element>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* The sheet is added at the end of the page, outside the main theme, so it needs its own. */}
        <Theme>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content
            className={styles.sheet}
            aria-describedby={undefined}
            onOpenAutoFocus={(event) => {
              opener.current = document.activeElement;
              // Start typing straight away when the sheet asks for text.
              const field = (event.currentTarget as HTMLElement).querySelector<HTMLInputElement>('input[type="text"]');
              if (!field) return;
              event.preventDefault();
              field.focus();
            }}
            onCloseAutoFocus={() => {
              // Back to the button that opened it, if it is still there.
              if (opener.current instanceof HTMLElement) opener.current.focus();
            }}
          >
            <div className={styles.top}>
              <Dialog.Title className={styles.title}>{title}</Dialog.Title>
              <Dialog.Close asChild>
                <IconButton icon={X} label={t('common.close')} />
              </Dialog.Close>
            </div>
            {children}
          </Dialog.Content>
        </Theme>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

import { ArrowLeft, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Badge } from './Badge';
import { CoverColour } from './CoverColour';
import { IconButton } from './IconButton';
import { useAppState } from '../state/appState';
import styles from './Page.module.scss';
import { Message } from './Message';
import { Peel } from './Peel';

interface PageProps {
  title: string;
  /** Where the back button goes. Leave it out for the main tabs. */
  back?: string;
  /** A button on the right of the title. */
  action?: ReactNode;
  /** The action goes under the title on the narrowest iPhones. */
  wideAction?: boolean;
  /** What matters most on this screen, on the yellow. */
  hero?: ReactNode;
  /** Leaves the background plain behind a chart in the hero. */
  plain?: boolean;
  children: ReactNode;
}

/** Every tab: a yellow top with the title, and a white panel with the rest. */
export function Page({ title, back, action, wideAction = false, hero, plain = false, children }: PageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { problem } = useAppState();
  return (
    <>
      <title>{`${title} · Cacho`}</title>
      <CoverColour />
      <header className={styles.cover}>
        <Peel shape={plain ? 'corner' : 'short'} />
        <div className={[styles.bar, wideAction && styles.wide].filter(Boolean).join(' ')}>
          {back && <IconButton icon={ArrowLeft} label={t('common.back')} floating onClick={() => void navigate(back)} />}
          <h1>{title}</h1>
          {action}
        </div>
        {hero}
      </header>
      <div className={styles.panel}>
        {problem && (
          <Message failed announce={false}>
            {t(`errors.${problem}`)}
          </Message>
        )}
        {children}
      </div>
    </>
  );
}

export function PageSection({ title, icon, children }: { title: string; icon?: LucideIcon; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <div className={styles.heading}>
        {icon && <Badge icon={icon} />}
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

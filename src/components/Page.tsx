import { ArrowLeft, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Badge } from './Badge';
import { IconButton } from './IconButton';
import styles from './Page.module.scss';
import { Peel } from './Peel';

interface PageProps {
  title: string;
  /** Where the back button goes. Leave it out for the main tabs. */
  back?: string;
  /** A button on the right of the title. */
  action?: ReactNode;
  /** What matters most on this screen, on the yellow. */
  hero?: ReactNode;
  children: ReactNode;
}

/** Every tab: a yellow top with the title, and a white panel with the rest. */
export function Page({ title, back, action, hero, children }: PageProps) {
  const navigate = useNavigate();
  return (
    <>
      <title>{`${title} · Cacho`}</title>
      <meta name="theme-color" content="#ffd60a" />
      <header className={styles.cover}>
        <Peel shape="short" />
        <div className={styles.bar}>
          {back && <IconButton icon={ArrowLeft} label="Back" floating onClick={() => void navigate(back)} />}
          <h1>{title}</h1>
          {action}
        </div>
        {hero}
      </header>
      <div className={styles.panel}>{children}</div>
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

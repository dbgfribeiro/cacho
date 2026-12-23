import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { IconButton } from './IconButton';
import styles from './Page.module.scss';

interface PageProps {
  title: string;
  /** Where the back button goes. Leave it out for the main tabs. */
  back?: string;
  /** Chips under the title that change what the screen shows. */
  tabs?: ReactNode;
  children: ReactNode;
}

/** A white screen with a title. */
export function Page({ title, back, tabs, children }: PageProps) {
  const navigate = useNavigate();
  return (
    <div className={styles.page}>
      <title>{`${title} · Cacho`}</title>
      <meta name="theme-color" content="#ffffff" />
      <header>
        {back && <IconButton icon={ArrowLeft} label="Back" onClick={() => void navigate(back)} />}
        <h1>{title}</h1>
      </header>
      {tabs && <div className={styles.tabs}>{tabs}</div>}
      {children}
    </div>
  );
}

export function PageSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

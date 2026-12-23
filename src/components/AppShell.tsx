import { Outlet } from 'react-router';
import styles from './AppShell.module.scss';
import { TabBar } from './TabBar';

export function AppShell() {
  return (
    <div className={styles.shell}>
      <main className={styles.content}>
        <Outlet />
      </main>
      <div className={styles.bottom}>
        <TabBar />
      </div>
    </div>
  );
}

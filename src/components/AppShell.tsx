import { Outlet, useLocation } from 'react-router';
import { CrashedScreen } from '../screens/CrashedScreen';
import styles from './AppShell.module.scss';
import { ErrorBoundary } from './ErrorBoundary';
import { TabBar } from './TabBar';

export function AppShell() {
  const { pathname } = useLocation();
  return (
    <div className={styles.shell}>
      <main className={styles.content}>
        {/* The key gives every page a fresh start, so the tabs still work after one fails. */}
        <ErrorBoundary key={pathname} fallback={<CrashedScreen />}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <div className={styles.bottom}>
        <TabBar />
      </div>
    </div>
  );
}

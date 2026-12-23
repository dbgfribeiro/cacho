import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AppShell } from './components/AppShell';
import { ComponentsScreen } from './screens/ComponentsScreen';
import { EditSpaceScreen } from './screens/EditSpaceScreen';
import { EmptyScreen } from './screens/EmptyScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SettingsPage } from './screens/SettingsPage';
import { SetupScreen } from './screens/SetupScreen';
import { ShoppingScreen } from './screens/ShoppingScreen';
import { SpacesScreen } from './screens/SpacesScreen';
import { SuggestionScreen } from './screens/SuggestionScreen';
import { TodayScreen } from './screens/TodayScreen';
import { useAppState } from './state/appState';
import { onReminderOpened } from './state/reminders';

// Loaded when it is opened, because the chart library is large.
const loadProgress = () => import('./screens/ProgressScreen');
const ProgressScreen = lazy(() => loadProgress().then((module) => ({ default: module.ProgressScreen })));

export function App() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Fetched ahead, so it also opens without a connection, or after a new version is published.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadProgress().catch(() => undefined);
    }, 2000);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  const navigate = useNavigate();
  useEffect(() => onReminderOpened((url) => void navigate(url)), [navigate]);

  const { data } = useAppState();
  if (data.needsSetup) return <SetupScreen />;

  return (
    <Routes>
      <Route path="setup" element={<SetupScreen />} />
      <Route path="snacks/:snackId" element={<SuggestionScreen />} />
      <Route element={<AppShell />}>
        <Route index element={<TodayScreen />} />
        <Route path="spaces" element={<SpacesScreen />} />
        <Route path="spaces/shopping" element={<ShoppingScreen />} />
        <Route path="spaces/:spaceId/edit" element={<EditSpaceScreen />} />
        <Route path="progress"
          element={
            <Suspense fallback={null}>
              <ProgressScreen />
            </Suspense>
          }
        />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="settings/:page" element={<SettingsPage />} />
        {import.meta.env.DEV && <Route path="components" element={<ComponentsScreen />} />}
        <Route path="*" element={<EmptyScreen title={t('errors.notFound')} text={t('errors.useTabs')} />} />
      </Route>
    </Routes>
  );
}

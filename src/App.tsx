import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { AppShell } from './components/AppShell';
import { ComponentsScreen } from './screens/ComponentsScreen';
import { EditSpaceScreen } from './screens/EditSpaceScreen';
import { EmptyScreen } from './screens/EmptyScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ShoppingScreen } from './screens/ShoppingScreen';
import { SpacesScreen } from './screens/SpacesScreen';
import { SuggestionScreen } from './screens/SuggestionScreen';
import { TodayScreen } from './screens/TodayScreen';

// Loaded when it is opened, because the chart library is large.
const ProgressScreen = lazy(() => import('./screens/ProgressScreen').then((module) => ({ default: module.ProgressScreen })));

export function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Routes>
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
        {import.meta.env.DEV && <Route path="components" element={<ComponentsScreen />} />}
        <Route path="*" element={<EmptyScreen title="Page not found" text="Use the tabs below to go back." />} />
      </Route>
    </Routes>
  );
}

import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { AppShell } from './components/AppShell';
import { ComponentsScreen } from './screens/ComponentsScreen';
import { EmptyScreen } from './screens/EmptyScreen';
import { SpacesScreen } from './screens/SpacesScreen';
import { SuggestionScreen } from './screens/SuggestionScreen';
import { TodayScreen } from './screens/TodayScreen';

export function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <Routes>
      <Route path="meals/:mealId" element={<SuggestionScreen />} />
      <Route element={<AppShell />}>
        <Route index element={<TodayScreen />} />
        <Route path="spaces" element={<SpacesScreen />} />
        <Route path="progress" element={<EmptyScreen title="Progress" />} />
        <Route path="settings" element={<EmptyScreen title="Settings" />} />
        {import.meta.env.DEV && <Route path="components" element={<ComponentsScreen />} />}
        <Route path="*" element={<EmptyScreen title="Page not found" text="Use the tabs below to go back." />} />
      </Route>
    </Routes>
  );
}

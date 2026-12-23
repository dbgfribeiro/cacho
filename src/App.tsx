import { Route, Routes } from 'react-router';
import { AppShell } from './components/AppShell';
import { ComponentsScreen } from './screens/ComponentsScreen';
import { EmptyScreen } from './screens/EmptyScreen';

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<EmptyScreen title="Today" />} />
        <Route path="spaces" element={<EmptyScreen title="Spaces" />} />
        <Route path="progress" element={<EmptyScreen title="Progress" />} />
        <Route path="settings" element={<EmptyScreen title="Settings" />} />
        {import.meta.env.DEV && <Route path="components" element={<ComponentsScreen />} />}
        <Route path="*" element={<EmptyScreen title="Page not found" text="Use the tabs below to go back." />} />
      </Route>
    </Routes>
  );
}

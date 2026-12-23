import { ChartLine, MapPin, Settings, Sun } from 'lucide-react';
import { NavLink } from 'react-router';
import styles from './TabBar.module.scss';

const tabs = [
  { to: '/', label: 'Today', icon: Sun },
  { to: '/spaces', label: 'Spaces', icon: MapPin },
  { to: '/progress', label: 'Progress', icon: ChartLine },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function TabBar() {
  return (
    <nav className={styles.tabs} aria-label="Main">
      {tabs.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} className={styles.tab}>
          <Icon aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

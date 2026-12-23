import { ChartLine, MapPin, Settings, Sun } from 'lucide-react';
import { NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import styles from './TabBar.module.scss';

const tabs = [
  { to: '/', key: 'today', icon: Sun },
  { to: '/spaces', key: 'spaces', icon: MapPin },
  { to: '/progress', key: 'progress', icon: ChartLine },
  { to: '/settings', key: 'settings', icon: Settings },
] as const;

export function TabBar() {
  const { t } = useTranslation();
  return (
    <nav className={styles.tabs} aria-label={t('tabs.label')}>
      {tabs.map(({ to, key, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} className={styles.tab}>
          <Icon aria-hidden />
          {t(`tabs.${key}`)}
        </NavLink>
      ))}
    </nav>
  );
}

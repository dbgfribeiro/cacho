import { ChevronRight, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from './Badge';
import styles from './LinkRow.module.scss';

/** A row that opens another page. `note` shows what is chosen there now. */
export function LinkRow({ to, icon, label, note }: { to: string; icon: LucideIcon; label: string; note?: string }) {
  return (
    <Link to={to} className={styles.row}>
      <Badge icon={icon} />
      <span className={styles.name}>
        {label}
        {note && <small>{note}</small>}
      </span>
      <ChevronRight size={20} aria-hidden />
    </Link>
  );
}

import { ChevronRight, ExternalLink, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from './Badge';
import styles from './LinkRow.module.scss';

/** A row that opens another page, or another site when it is `external`. `note` shows what is chosen there now. */
export function LinkRow({ to, icon, label, note, external = false }: { to: string; icon: LucideIcon; label: string; note?: string; external?: boolean }) {
  const Arrow = external ? ExternalLink : ChevronRight;
  return (
    <Link to={to} className={styles.row} {...(external && { target: '_blank', rel: 'noreferrer' })}>
      <Badge icon={icon} />
      <span className={styles.name}>
        {label}
        {note && <small>{note}</small>}
      </span>
      <Arrow size={20} aria-hidden />
    </Link>
  );
}

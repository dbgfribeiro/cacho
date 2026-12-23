import { ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Sheet } from './Sheet';
import styles from './Tile.module.scss';

interface TileProps {
  title: string;
  /** The number that matters, such as "4". */
  figure: string;
  /** Small, after the number, such as "days". */
  unit?: string;
  /** Completes it, such as "of 6 eaten". */
  note: string;
  /** A small drawing at the bottom. The words must already say the same. */
  picture?: ReactNode;
  /** Drawn behind everything else. */
  background?: ReactNode;
  /** The title of the sheet, when it is not the same. */
  detailTitle?: string;
  /** What opens when the tile is tapped. */
  children: ReactNode;
}

/** A square widget with one number. Tap it to see where the number comes from. */
export function Tile({ title, figure, unit, note, picture, background, detailTitle = title, children }: TileProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={styles.tile}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
      >
        {background}
        <span className={styles.top}>
          {title}
          <ChevronRight size={16} aria-hidden />
        </span>
        <span>
          <strong>
            {figure} {unit && <span>{unit}</span>}
          </strong>{' '}
          <small>{note}</small>
        </span>
        {picture && (
          <span className={styles.picture} aria-hidden>
            {picture}
          </span>
        )}
      </button>
      <Sheet title={detailTitle} open={open} onOpenChange={setOpen}>
        {children}
      </Sheet>
    </>
  );
}

import styles from './Peel.module.scss';

interface Band {
  path: string;
  tone: 'light' | 'lighter' | 'deep';
  width: number;
}

type Shape = 'full' | 'short' | 'corner';

const drawings: Record<Shape, { height: number; bands: readonly Band[] }> = {
  full: {
    height: 844,
    bands: [
      { path: 'M-70 470C60 760 300 800 470 560', tone: 'deep', width: 190 },
      { path: 'M-70 440C60 720 300 760 470 520', tone: 'light', width: 120 },
      { path: 'M-60 412C70 680 290 720 460 486', tone: 'lighter', width: 34 },
      { path: 'M250 -60C300 70 380 120 470 130', tone: 'light', width: 110 },
      { path: 'M280 -70C326 40 400 86 480 92', tone: 'lighter', width: 26 },
    ],
  },
  short: {
    height: 400,
    bands: [
      { path: 'M-60 250C80 420 300 400 450 190', tone: 'deep', width: 120 },
      { path: 'M-60 226C80 390 300 370 450 160', tone: 'light', width: 74 },
      { path: 'M-50 206C84 362 292 344 440 140', tone: 'lighter', width: 20 },
      { path: 'M230 -50C290 60 370 100 470 100', tone: 'light', width: 90 },
    ],
  },
  // Only at the top, for a chart that needs a plain background.
  corner: {
    height: 400,
    bands: [{ path: 'M230 -50C290 60 370 100 470 100', tone: 'light', width: 90 }],
  },
};

/** Curved bands in tints of the yellow, behind the content. They give the glass something to pick up. */
export function Peel({ shape }: { shape: Shape }) {
  const { height, bands } = drawings[shape];
  return (
    <svg className={styles.peel} viewBox={`0 0 390 ${String(height)}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      {bands.map(({ path, tone, width }) => (
        <path key={path} d={path} className={styles[tone]} strokeWidth={width} />
      ))}
    </svg>
  );
}

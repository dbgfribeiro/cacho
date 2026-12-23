import styles from './Liquid.module.scss';

const WIDTH = 430;
const HEIGHT = 32;

/** A smooth wave around `middle`, filled down to the bottom of the strip. */
function wave(middle: number, height: number, shift: number) {
  const points = Array.from({ length: 61 }, (_, i) => {
    const y = middle + height * Math.sin((i / 60) * 1.4 * 2 * Math.PI + shift);
    return `${((i * WIDTH) / 60).toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M${points.join('L')}L${String(WIDTH)} ${String(HEIGHT)}L0 ${String(HEIGHT)}Z`;
}

const back = wave(11, 8, 0);
const front = wave(20, 7, 2.5);

interface LiquidProps {
  /** How full it is, from 0 to 1. */
  level: number;
  /** Changes with every drink. The waves sway once each time, and then rest. */
  move: number;
}

/** Water that fills its parent, which needs `position: relative`, `overflow: hidden` and `isolation: isolate`. */
export function Liquid({ level, move }: LiquidProps) {
  // The 16px keep the waves out of sight when empty, and above the top when full.
  const transform = `translateY(calc(${String((1 - level) * 100)}% + ${String((0.5 - level) * 32)}px))`;
  return (
    <div className={styles.liquid} style={{ transform }} aria-hidden>
      <svg key={move} className={move > 0 ? styles.moving : undefined} viewBox={`0 0 ${String(WIDTH)} ${String(HEIGHT)}`} preserveAspectRatio="none">
        <path className={styles.back} d={back} />
        <path className={styles.front} d={front} />
      </svg>
    </div>
  );
}

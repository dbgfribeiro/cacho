import { Banana, Check, CircleQuestionMark, SkipForward, Utensils } from 'lucide-react';
import { VisuallyHidden } from 'radix-ui';
import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { foodIcon } from '../data/foodIcons';
import { MEALS, dayProgress, dueTime, isSkipped, isUnanswered, mealNow, nextSnack } from '../data/rules';
import type { Food, Snack } from '../data/types';
import { useAppState } from '../state/appState';
import { Badge } from './Badge';
import { Button } from './Button';
import styles from './DayLine.module.scss';
import { Sheet } from './Sheet';

interface DayLineProps {
  now: string;
  /** The first food of the next snack, for its picture. */
  food?: Pick<Food, 'name' | 'icon'>;
}

/** The day from left to right. A snack whose time has come can be tapped, to log it late. An eaten one can be taken back. */
export function DayLine({ now, food }: DayLineProps) {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const { snacks, mainMeals, settings } = data;
  // The snack as it was when tapped, so the sheet does not change while it closes.
  const [asked, setAsked] = useState<Snack>();
  const [asking, setAsking] = useState(false);
  const meal = mealNow(mainMeals, now);
  const next = meal ? undefined : nextSnack(data, now);
  const stops = [
    ...snacks.map((snack) => ({ time: dueTime(snack, mainMeals), id: snack.id, snack })),
    ...MEALS.map((id) => ({ time: mainMeals[id], id, snack: undefined })),
  ].sort((a, b) => a.time.localeCompare(b.time));

  const snackStop = (snack: Snack, time: string) => {
    const skipped = isSkipped(snack, mainMeals, now);
    const unanswered = isUnanswered(snack, mainMeals, settings.missedAfter, now);
    const status = snack.eaten
      ? t('today.eaten')
      : skipped
        ? t('today.skipped')
        : unanswered
          ? t('today.unanswered')
          : snack.movedTo && t('today.moved');
    const icon = snack.eaten
      ? Check
      : skipped
        ? SkipForward
        : unanswered
          ? CircleQuestionMark
          : snack === next && food
            ? foodIcon(food)
            : Banana;
    const content = (
      <>
        <Badge
          large
          icon={icon}
          className={styles.stop}
          tone={snack.eaten ? 'done' : skipped ? 'quiet' : snack === next ? 'strong' : 'soft'}
        />
        <time>{time}</time>
        <VisuallyHidden.Root>{[snack.name, status].filter(Boolean).join(', ')}</VisuallyHidden.Root>
      </>
    );
    if (!snack.eaten && now < time) return content;
    return (
      <button
        type="button"
        className={styles.late}
        onClick={() => {
          setAsked(snack);
          setAsking(true);
        }}
      >
        {content}
      </button>
    );
  };

  return (
    <>
      <ol
        className={styles.line}
        style={
          {
            '--stops': stops.length,
            '--gone': dayProgress(
              stops.map(({ time }) => time),
              now,
            ),
          } as CSSProperties
        }
      >
        {stops.map(({ time, id, snack }) => (
          <li key={id} className={snack || id === meal ? undefined : styles.meal}>
            {snack ? (
              snackStop(snack, time)
            ) : (
              <>
                {id === meal ? (
                  <Badge large icon={Utensils} tone="strong" className={styles.stop} />
                ) : (
                  <span className={now < time ? styles.point : styles.past} aria-hidden />
                )}
                <time>{time}</time>
                <VisuallyHidden.Root>{t(`today.${id}`)}</VisuallyHidden.Root>
              </>
            )}
          </li>
        ))}
      </ol>
      <Sheet
        title={asked ? (asked.eaten ? asked.name : t('today.askLate', { snack: asked.name.toLowerCase() })) : ''}
        open={asking}
        onOpenChange={setAsking}
      >
        {asked?.eaten && <p>{t('today.isEaten')}</p>}
        <Button
          kind={asked?.eaten ? 'soft' : undefined}
          onClick={() => {
            if (!asked) return;
            dispatch({ type: asked.eaten ? 'undoEat' : 'eat', snackId: asked.id });
            notify(t(asked.eaten ? 'today.eatenUndone' : 'suggestion.logged', { snack: asked.name }));
            setAsking(false);
          }}
        >
          {t(asked?.eaten ? 'today.undoEaten' : 'suggestion.ate')}
        </Button>
      </Sheet>
    </>
  );
}

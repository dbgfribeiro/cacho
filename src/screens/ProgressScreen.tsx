import { Dumbbell, List, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AreaBars } from '../components/AreaBars';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { ByWeek } from '../components/ByWeek';
import { IconButton } from '../components/IconButton';
import { Liquid } from '../components/Liquid';
import { Page } from '../components/Page';
import { Segments } from '../components/Segments';
import { Sheet } from '../components/Sheet';
import { Tile } from '../components/Tile';
import { WeekChart } from '../components/WeekChart';
import { WeightChart } from '../components/WeightChart';
import { WeightTip } from '../components/WeightTip';
import { WeightForm } from '../components/WeightForm';
import { offered } from '../data/areas';
import { areaIcon } from '../data/icons';
import { toDay, weekOf } from '../data/dates';
import { daysSinceTrained, recentWeights, weekLog, workoutsInWeek } from '../data/rules';
import type { Weight } from '../data/types';
import { totalMl } from '../data/water';
import { formatDay, kilos, listText, litres, weekdayName } from '../i18n/text';
import { useAppState } from '../state/appState';
import styles from './ProgressScreen.module.scss';

const periods = { month: 30, quarter: 91, all: undefined } as const;
type Period = keyof typeof periods;

export function ProgressScreen() {
  const { t } = useTranslation();
  const { data } = useAppState();
  const [period, setPeriod] = useState<Period>('quarter');
  const today = toDay(new Date());

  return (
    <Page
      title={t('progress.title')}
      wideAction
      plain
      action={
        data.weights.length > 1 && (
          <Segments<Period>
            label={t('progress.period')}
            options={{ month: t('progress.periods.month'), quarter: t('progress.periods.quarter'), all: t('progress.periods.all') }}
            value={period}
            onChange={setPeriod}
          />
        )
      }
      hero={<WeightNow weights={data.weights} shown={recentWeights(data.weights, today, periods[period])} today={today} />}
    >
      <WeightTip />
      <section className={styles.week}>
        <h2>{t('progress.thisWeek')}</h2>
        <div className={styles.tiles}>
          <SnacksTile today={today} />
          <WaterTile today={today} />
          <WorkoutsTile today={today} />
          <AreasTile today={today} />
        </div>
      </section>
    </Page>
  );
}

function WeightNow({ weights, shown, today }: { weights: readonly Weight[]; shown: readonly Weight[]; today: string }) {
  const { t } = useTranslation();
  const { data, dispatch, notify } = useAppState();
  const [sheet, setSheet] = useState<'log' | 'all'>();
  const close = () => {
    setSheet(undefined);
  };

  const last = weights.at(-1);
  const [first] = shown;
  const change = first && last ? Math.round((last.kg - first.kg) * 10) / 10 : 0;
  const direction = change === 0 ? 'progress.same' : change > 0 ? 'progress.up' : 'progress.down';

  return (
    <>
      {last ? (
        <div className={styles.now}>
          <div>
            <p className={styles.kilos}>
              {kilos(last.kg)} <span>kg</span>
            </p>
            <p className={styles.over} aria-live="polite">
              {first && shown.length > 1
                ? t(direction, { kg: kilos(Math.abs(change)), date: formatDay(first.date) })
                : t(weights.length > 1 ? 'progress.noneInPeriod' : 'progress.oneWeight')}
            </p>
          </div>
          <IconButton
            icon={List}
            label={t('progress.allWeights')}
            floating
            onClick={() => {
              setSheet('all');
            }}
          />
        </div>
      ) : (
        <p>{t('progress.noWeights')}</p>
      )}
      <WeightChart weights={shown} goal={data.settings.weightGoal} />
      <Button
        floating
        onClick={() => {
          setSheet('log');
        }}
      >
        <Plus aria-hidden />
        {t('progress.logWeight')}
      </Button>
      <Sheet title={t('progress.todayWeight')} open={sheet === 'log'} onOpenChange={close}>
        <WeightForm
          label={t('progress.weightLabel')}
          submit={t('progress.logWeight')}
          onSave={(kg) => {
            dispatch({ type: 'logWeight', weight: { date: today, kg } });
            close();
            notify(t('progress.weightLogged'));
          }}
        />
      </Sheet>
      <Sheet title={t('progress.weights')} open={sheet === 'all'} onOpenChange={close}>
        <ul className={styles.list}>
          {[...weights].reverse().map(({ date, kg }) => (
            <li key={date}>
              <time dateTime={date}>{formatDay(date)}</time>
              {kilos(kg)} kg
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}

/** The first day saved, so the arrows stop there. */
function useFirstDay() {
  const { pastDays, workouts, day } = useAppState().data;
  return [day, ...pastDays.map(({ date }) => date), ...workouts.map(({ date }) => date)].sort()[0] ?? day;
}

function SnacksTile({ today }: { today: string }) {
  const { t } = useTranslation();
  const { data } = useAppState();
  const since = useFirstDay();
  const week = weekLog(data, today);
  const planned = week.reduce((sum, day) => sum + day.planned, 0);

  return (
    <Tile
      title={t('progress.snacks')}
      figure={String(week.reduce((sum, day) => sum + day.eaten, 0))}
      note={t('progress.planned', { count: planned })}
      picture={
        <span className={styles.bars}>
          {week.map(({ date, eaten, planned: goal }) => (
            <i key={date}>
              <b style={{ height: `${String(goal > 0 ? (eaten / goal) * 100 : 0)}%` }} />
            </i>
          ))}
        </span>
      }
    >
      <ByWeek today={today} since={since}>
        {(shownDay) => {
          const days = weekLog(data, today, shownDay);
          if (days.every(({ planned: goal }) => goal === 0)) return <p>{t('progress.noNumbers')}</p>;
          return (
            <WeekChart
              key={shownDay}
              days={days.map(({ date, eaten, planned: goal }) => ({
                date,
                value: goal > 0 ? eaten : undefined,
                goal,
                label: String(eaten),
                text: t('progress.snacksOn', { day: weekdayName(date), value: eaten, goal }),
              }))}
            />
          );
        }}
      </ByWeek>
    </Tile>
  );
}

function WaterTile({ today }: { today: string }) {
  const { t } = useTranslation();
  const { data } = useAppState();
  const goal = data.settings.waterGoal;
  const total = totalMl(data.drinks);
  const since = data.pastDays.find(({ waterMl }) => waterMl !== undefined)?.date ?? today;

  return (
    <Tile
      title={t('progress.waterToday')}
      detailTitle={t('progress.water')}
      figure={litres(total)}
      unit="L"
      note={t('water.ofGoal', { litres: litres(goal) })}
      background={<Liquid level={Math.min(1, total / goal)} />}
    >
      <ByWeek today={today} since={since}>
        {(shownDay) => (
          <WeekChart
            key={shownDay}
            days={weekLog(data, today, shownDay).map(({ date, waterMl }) => ({
              date,
              value: waterMl,
              goal,
              label: litres(waterMl ?? 0),
              text: t('progress.waterOn', { day: weekdayName(date), value: litres(waterMl ?? 0) }),
            }))}
          />
        )}
      </ByWeek>
      <p className={styles.muted}>{t('progress.waterGoal', { litres: litres(goal) })}</p>
    </Tile>
  );
}

function WorkoutsTile({ today }: { today: string }) {
  const { t } = useTranslation();
  const { data } = useAppState();
  const since = useFirstDay();
  const goal = data.settings.workoutGoal;
  const done = workoutsInWeek(data.workouts, today).length;

  return (
    <Tile
      title={t('progress.workouts')}
      figure={String(done)}
      note={t('progress.ofGoal', { goal })}
      picture={
        <span className={styles.workouts}>
          {Array.from({ length: goal }, (_, i) => (
            <i key={i} className={i < done ? styles.done : undefined}>
              {i < done && <Dumbbell />}
            </i>
          ))}
        </span>
      }
    >
      <ByWeek today={today} since={since}>
        {(shownDay) => {
          const workouts = workoutsInWeek(data.workouts, shownDay);
          if (workouts.length === 0) return <p>{t('progress.noWorkouts')}</p>;
          return (
            <ul className={styles.list}>
              {weekOf(shownDay).flatMap((date) =>
                workouts
                  .filter((workout) => workout.date === date)
                  .map(({ areas, ...workout }) => ({ ...workout, trained: data.areas.filter(({ id }) => areas.includes(id)) }))
                  .map(({ id, time, trained }) => (
                    <li key={id}>
                      <Badge icon={trained[0] ? areaIcon(trained[0]) : Dumbbell} />
                      <span>
                        {weekdayName(date)}
                        <small>{listText(trained.map(({ name }) => name))}</small>
                      </span>
                      <time dateTime={`${date}T${time}`}>{time}</time>
                    </li>
                  )),
              )}
            </ul>
          );
        }}
      </ByWeek>
    </Tile>
  );
}

function AreasTile({ today }: { today: string }) {
  const { t } = useTranslation();
  const { data } = useAppState();
  const since = daysSinceTrained(data, today);
  const [longest] = since;
  const never = offered(data.areas).filter(({ id }) => !since.some(({ area }) => area.id === id));

  return (
    <Tile
      title={longest ? longest.area.name : t('progress.areas')}
      detailTitle={t('progress.sinceTrained')}
      figure={longest ? String(longest.days) : '–'}
      unit={longest && t('progress.dayUnit', { count: longest.days })}
      note={t(longest ? 'progress.longest' : 'progress.noAreas')}
      picture={longest && <Badge icon={areaIcon(longest.area)} />}
    >
      {since.length > 0 ? <AreaBars areas={since} /> : <p>{t('progress.noAreas')}</p>}
      {since.length > 0 && never.length > 0 && (
        <p className={styles.muted}>{t('progress.notYet', { areas: listText(never.map(({ name }) => name)) })}</p>
      )}
    </Tile>
  );
}

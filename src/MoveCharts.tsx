import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatAmount } from './amount';
import { BarChart } from './BarChart';
import { ChipRow, CompareNote, describeChange, RowsCard } from './chartParts';
import { getAmountSeries, getBuckets, getMonthWeeks, round, toBars, type Target } from './charts';
import { formatDate, formatShort } from './dates';
import { GroupBars } from './GroupBars';
import { useT } from './i18n';
import { LineChart, Sparkline } from './LineChart';
import {
  getBest,
  getBestWeek,
  getFastest,
  getLastPair,
  getMainMetric,
  getMoves,
  getMoveTotals,
  getMoveTypes,
  getPace,
  getPaceTicks,
  hasKm,
  type Metric,
  type Move,
} from './moves';
import { dailyTargetOn } from './goals';
import { Segments } from './Segments';
import { StatTile } from './StatTile';
import type { Habit } from './storage';
import { formatPace, formatTime } from './templates';
import type { Theme } from './theme';
import { unitLabel } from './units';
import { getPeriods } from './workouts';

type Props = {
  habit: Habit;
  year: number;
  /** 0-11; yılın tamamı için null */
  month: number | null;
  today: string;
  /** Dönemde kayıt yok; yalnızca tüm zamanların rekorları gösterilir. */
  empty: boolean;
  /** Ay görünümünde günlük hedefler */
  dailyTargets?: Target;
  color: string;
  theme: Theme;
};

type Shown = Metric | 'pace';

/** Koşu ve yürüyüşün özeti, gelişimi, rekorları ve türleri */
export function MoveCharts({ habit, year, month, today, empty, dailyTargets, color, theme }: Props) {
  const { t } = useT();
  const [selected, setSelected] = useState<Shown | null>(null);
  const [type, setType] = useState<string | null>(null);

  const isRun = habit.template === 'run';
  const main = getMainMetric(habit);
  const km = hasKm(habit);

  const labels: Record<Shown, string> = {
    distance: t('move.distance'),
    duration: t('move.duration'),
    steps: t('move.steps'),
    pace: t('move.pace'),
  };
  const formatDuration = (minutes: number) => {
    const whole = Math.round(minutes);
    if (whole < 60) return t('move.minutes', { minutes: formatAmount(whole) });
    return t('move.hours', { hours: formatAmount(Math.floor(whole / 60)), minutes: whole % 60 });
  };
  const formatDistance = (value: number) => {
    // Koşuda mesafe alışkanlığın kendi birimiyledir.
    const unit = isRun ? habit.unit : 'km';
    return `${formatAmount(round(value))} ${unitLabel(unit, value)}`;
  };
  const formats: Record<Shown, (value: number) => string> = {
    distance: formatDistance,
    duration: formatDuration,
    steps: (value) => `${formatAmount(Math.round(value))} ${unitLabel('step', value)}`,
    pace: formatPace,
  };
  /** 23 sn, 1:05 dk */
  const formatGap = (minutes: number) => {
    const seconds = Math.round(Math.abs(minutes) * 60);
    return seconds < 60
      ? t('move.seconds', { count: seconds })
      : t('move.minuteSeconds', { time: formatTime(seconds / 60) });
  };
  const describePace = (now: number, before: number) =>
    Math.round((now - before) * 60) === 0
      ? t('workout.same')
      : t(now < before ? 'move.faster' : 'move.slower', { time: formatGap(now - before) });

  // --- Rekorlar: tüm zamanlar ---
  const all = getMoves(habit);
  const bestRow = (name: string, metric: Metric) => {
    const best = getBest(all, metric);
    return best ? [{ name, value: formats[metric](best[metric]!), note: formatDate(best.day) }] : [];
  };
  const fastestRow = (limit: number) => {
    const fastest = isRun && km ? getFastest(all, limit) : null;
    if (!fastest) return [];
    const { move, pace } = fastest;
    return [
      {
        name: t('move.fastest', { km: limit }),
        value: formatPace(pace),
        note: t('move.recordNote', { date: formatDate(move.day), distance: formatDistance(move.distance!) }),
      },
    ];
  };
  const bestWeek = isRun ? getBestWeek(all) : null;
  const records = (
    <RowsCard
      title={t('workout.recordsTitle')}
      note={t('workout.recordsNote')}
      rows={
        isRun
          ? [
              ...bestRow(t('move.longestRun'), 'distance'),
              ...fastestRow(5),
              ...fastestRow(10),
              ...(bestWeek
                ? [
                    {
                      name: t('move.bestWeek'),
                      value: formatDistance(bestWeek.distance),
                      note: t('move.weekRange', {
                        start: formatShort(bestWeek.start),
                        end: formatDate(bestWeek.end),
                      }),
                    },
                  ]
                : []),
            ]
          : [
              ...bestRow(t('move.mostSteps'), 'steps'),
              ...bestRow(t('move.longestDistance'), 'distance'),
              ...bestRow(t('move.longestDuration'), 'duration'),
            ]
      }
      theme={theme}
    />
  );
  if (empty) return records;

  const { current, previous } = getPeriods(year, month, today);
  const moves = getMoves(habit, ...current);
  const totals = getMoveTotals(moves);
  const before = getMoveTotals(getMoves(habit, ...previous));
  const buckets = getBuckets(year, month);
  const amounts = getAmountSeries(habit, ...current);
  const pace = km ? totals.pace : null;

  // --- Özet kutuları: ana ölçü, kayıt sayısı, girilen diğerleri ---
  const metrics: Metric[] = ['distance', 'duration', 'steps'];
  const others = metrics.filter((metric) => metric !== main && totals[metric] > 0);
  const totalLabels: Record<Metric, string> = {
    distance: t('move.totalDistance'),
    duration: t('move.totalDuration'),
    steps: t('move.totalSteps'),
  };
  const spark = toBars(buckets, amounts, 'sum').flatMap(({ value }) => (value > 0 ? [value] : []));
  const totalTile = (metric: Metric, line = false) => (
    <StatTile
      key={metric}
      label={totalLabels[metric]}
      value={formats[metric](totals[metric])}
      {...describeChange(totals[metric], before[metric])}
      theme={theme}
    >
      {line && <Sparkline values={spark} color={color} />}
    </StatTile>
  );

  // --- Gelişim çizgisi ---
  const types = [...new Set(moves.flatMap((move) => move.type ?? []))];
  const shownType = type !== null && types.includes(type) ? type : null;
  const filtered = moves.filter((move) => shownType === null || move.type === shownType);
  const measure = (items: Move[], shown: Shown): number | null => {
    if (shown === 'pace') return km ? getPace(items) : null;
    const values = items.flatMap((move) => move[shown] || []);
    return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  };
  const order: Shown[] = isRun
    ? ['pace', 'distance', 'duration']
    : [main, ...metrics.filter((metric) => metric !== main), 'pace'];
  const available = order.filter((item) => measure(filtered, item) !== null);
  const shown = available.find((item) => item === selected) ?? available[0];
  const points = shown
    ? buckets.flatMap(({ start, end, name }, i) => {
        const value = measure(filtered.filter(({ day }) => day >= start && day <= end), shown);
        return value === null ? [] : [{ at: i / (buckets.length - 1), name, value }];
      })
    : [];
  const hints = [
    points.length > 1
      ? t('workout.range', {
          first: formats[shown](points[0].value),
          last: formats[shown](points[points.length - 1].value),
        })
      : points.length === 1 && formats[shown](points[0].value),
    shown === 'pace' && points.length > 1 && t('move.paceHint'),
    month === null && t('move.monthHint'),
  ].filter(Boolean);

  // --- Dönem çubukları ---
  const reached = Object.keys(amounts).filter((day) => {
    const target = dailyTargetOn(habit, day);
    return target !== undefined && amounts[day] >= target;
  }).length;

  // --- Aynı türdeki son iki kayıt ---
  const pair = moves.length > 0 ? getLastPair(all.filter(({ day }) => day <= current[1])) : null;
  const pairRows = pair
    ? order.flatMap((item) => {
        const [now, old] = [measure([pair.last], item), measure([pair.previous], item)];
        if (now === null || old === null) return [];
        // Tek kayıtta süre saniyesiyle yazılır.
        const format =
          item === 'duration'
            ? (value: number) => t('move.minuteSeconds', { time: formatTime(value) })
            : formats[item];
        const difference = round(now - old);
        const sign = difference > 0 ? '+' : '−';
        const value =
          item === 'pace'
            ? describePace(now, old)
            : difference === 0
              ? t('workout.same')
              : `${sign}${item === 'duration' ? formatGap(now - old) : format(Math.abs(difference))}`;
        return [{ name: labels[item], value, note: `${format(old)} → ${format(now)}` }];
      })
    : [];

  return (
    <>
      {before.count > 0 && <CompareNote previous={previous} yearly={month === null} theme={theme} />}
      <View style={styles.tiles}>
        {totalTile(main, true)}
        <StatTile
          label={t(isRun ? 'move.runs' : 'move.walks')}
          value={formatAmount(totals.count)}
          {...describeChange(totals.count, before.count)}
          theme={theme}
        />
        {others.map((metric) => totalTile(metric))}
        {pace !== null && (isRun || others.length < 2) && (
          <StatTile
            label={t('move.averagePace')}
            value={formatPace(pace)}
            note={before.pace === null ? undefined : describePace(pace, before.pace)}
            theme={theme}
          />
        )}
      </View>

      {points.length > 0 && (
        <LineChart
          key={`${shown}-${shownType}`}
          title={t('move.progress')}
          summary={hints.join(' · ')}
          points={points}
          axis={buckets.flatMap(({ axis }, i) =>
            axis ? [{ at: i / (buckets.length - 1), label: axis }] : [],
          )}
          format={formats[shown]}
          ticks={shown === 'pace' ? getPaceTicks(points.map(({ value }) => value)) : undefined}
          tickLabel={shown === 'pace' ? formatTime : undefined}
          inverted={shown === 'pace'}
          color={color}
          theme={theme}
        >
          {available.length > 1 && (
            <Segments
              options={available.map((id) => ({ id, label: labels[id] }))}
              selected={shown}
              theme={theme}
              onSelect={setSelected}
            />
          )}
          {types.length > 1 && (
            <ChipRow
              options={[
                { id: null, label: t('move.allTypes') },
                ...types.map((id) => ({ id, label: id })),
              ]}
              selected={shownType}
              theme={theme}
              onSelect={setType}
            />
          )}
        </LineChart>
      )}

      {totals[main] > 0 && (
        <BarChart
          title={t(month === null ? 'move.months' : 'move.weeks', { label: labels[main] })}
          summary={t('chart.total', { amount: formats[main](totals[main]) })}
          bars={toBars(month === null ? buckets : getMonthWeeks(year, month), amounts, 'sum')}
          format={formats[main]}
          color={color}
          theme={theme}
        />
      )}
      {totals[main] > 0 && dailyTargets && (
        <BarChart
          title={t('move.days', { label: labels[main] })}
          summary={t('move.targetDays', { reached, total: Object.keys(amounts).length })}
          bars={toBars(buckets, amounts, 'sum')}
          target={dailyTargets}
          format={formats[main]}
          color={color}
          theme={theme}
        />
      )}

      {records}

      <GroupBars
        title={t('move.types')}
        groups={getMoveTypes(moves, main)}
        format={formats[main]}
        color={color}
        theme={theme}
      />
      {pair && (
        <RowsCard
          title={t('workout.compareTitle', { type: pair.last.type! })}
          note={t('workout.compareDays', {
            previous: formatShort(pair.previous.day),
            last: formatShort(pair.last.day),
          })}
          rows={pairRows}
          theme={theme}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});

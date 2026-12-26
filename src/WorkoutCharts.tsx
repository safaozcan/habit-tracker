import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import { BarChart } from './BarChart';
import { ChipRow, CompareNote, describeChange, describeProgress, RowsCard } from './chartParts';
import { getAmountSeries, getBuckets, getMonthWeeks, toBars } from './charts';
import { formatDate, formatShort } from './dates';
import { GroupBars } from './GroupBars';
import { useT } from './i18n';
import { LineChart, Sparkline, type LinePoint } from './LineChart';
import { muscleLabel, MUSCLES } from './muscles';
import { RadarChart } from './RadarChart';
import { Segments } from './Segments';
import { StatTile } from './StatTile';
import type { Habit } from './storage';
import { Tap } from './Tap';
import type { Theme } from './theme';
import {
  compareLastSameType,
  getExerciseNames,
  getExerciseSeries,
  getMeasures,
  getMuscleSets,
  getPeriods,
  getRecords,
  getTotals,
  getTypeCounts,
  getWorkouts,
  type Measure,
} from './workouts';

type Props = {
  habit: Habit;
  /** Gelişim grafiğinin başlığı */
  title: string;
  year: number;
  /** 0-11; yılın tamamı için null */
  month: number | null;
  today: string;
  /** Dönemde kayıt yok; yalnızca tüm zamanların rekorları gösterilir. */
  empty: boolean;
  color: string;
  theme: Theme;
  /** Kartların dışındaki yazılar için sayfanın renkleri */
  pageTheme: Theme;
};

const SHORT_RECORDS = 5;

const formatWeight = (value: number) => `${formatAmount(value)} kg`;

/** Ağırlık antrenmanının özeti, gelişimi, rekorları ve dağılımları */
export function WorkoutCharts({ habit, title, year, month, today, empty, color, theme, pageTheme }: Props) {
  const { t, tp } = useT();
  const [exercise, setExercise] = useState<string | null>(null);
  const [measure, setMeasure] = useState<Measure>('max');
  const [allRecords, setAllRecords] = useState(false);

  const all = getWorkouts(habit);
  const records = getRecords(all);
  const shownRecords = allRecords ? records : records.slice(0, SHORT_RECORDS);
  const recordsCard = (
    <RowsCard
      title={t('workout.recordsTitle')}
      note={t('workout.recordsNote')}
      rows={shownRecords.map(({ name, day, reps, weight }) => ({
        name,
        value: weight
          ? t('workout.record', { weight: formatWeight(weight), reps })
          : tp('workout.repsCount', reps),
        note: formatDate(day),
      }))}
      theme={theme}
    >
      {records.length > SHORT_RECORDS && (
        <Tap
          onPress={() => setAllRecords(!allRecords)}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={[styles.strong, { color: theme.text }]}>
            {t(allRecords ? 'workout.showLess' : 'workout.showAll')}
          </Text>
        </Tap>
      )}
    </RowsCard>
  );
  if (empty) return recordsCard;

  const { current, previous } = getPeriods(year, month, today);
  const workouts = getWorkouts(habit, ...current);
  const totals = getTotals(habit, ...current);
  const before = getTotals(habit, ...previous);
  const amounts = getAmountSeries(habit, ...current);
  const buckets = getBuckets(year, month);
  const change = (key: keyof typeof totals) => describeChange(totals[key], before[key]);
  const compares = (['volume', 'workouts', 'sets', 'reps'] as const).some((key) => change(key).note);

  const names = getExerciseNames(workouts);
  const name = names.find((item) => item === exercise) ?? names[0];
  const measures = name ? getMeasures(workouts, name) : [];
  const shown = measures.find((item) => item === measure) ?? measures[0];
  const series = shown ? getExerciseSeries(workouts, name, shown) : {};
  const formatMeasure = (value: number) =>
    shown === 'reps' ? tp('workout.repsCount', value) : formatWeight(value);
  // Ayda her antrenman, yılda her ay bir noktadır.
  const points: LinePoint[] = toBars(buckets, series, shown === 'volume' ? 'sum' : 'max').flatMap(
    (bar, i) => (bar.value > 0 ? [{ at: i / (buckets.length - 1), ...bar }] : []),
  );
  const axis = buckets.flatMap((bucket, i) =>
    bucket.axis ? [{ at: i / (buckets.length - 1), label: bucket.axis }] : [],
  );
  const measureLabels: Record<Measure, string> = {
    weight: t('workout.measure.weight'),
    max: t('workout.measure.max'),
    volume: t('workout.measure.volume'),
    reps: t('workout.measure.reps'),
  };

  const muscleSets = getMuscleSets(workouts, habit.muscles);
  const oldMuscleSets = getMuscleSets(getWorkouts(habit, ...previous), habit.muscles);
  const muscles = MUSCLES.flatMap((id) => {
    const [value, old] = [muscleSets[id] ?? 0, oldMuscleSets[id] ?? 0];
    return value + old > 0 ? [{ id, name: muscleLabel(id), value, previous: old }] : [];
  });
  const axes = muscles.filter(({ id }) => id !== 'other');
  const worked = axes.filter(({ value }) => value > 0);

  const comparison = compareLastSameType(
    workouts.length > 0 ? all.filter(({ day }) => day <= current[1]) : [],
  );
  const volumeBars = toBars(month === null ? buckets : getMonthWeeks(year, month), amounts, 'sum');
  const spark = toBars(buckets, amounts, 'sum').flatMap(({ value }) => (value > 0 ? [value] : []));

  return (
    <>
      {compares && <CompareNote previous={previous} yearly={month === null} theme={pageTheme} />}
      <View style={styles.tiles}>
        <StatTile
          label={t('workout.volume')}
          value={formatWeight(totals.volume)}
          {...change('volume')}
          theme={theme}
        >
          <Sparkline values={spark} color={color} />
        </StatTile>
        <StatTile
          label={t('workout.workouts')}
          value={formatAmount(totals.workouts)}
          {...change('workouts')}
          theme={theme}
        />
        {totals.sets > 0 && (
          <>
            <StatTile
              label={t('workout.sets')}
              value={formatAmount(totals.sets)}
              {...change('sets')}
              theme={theme}
            />
            <StatTile
              label={t('workout.reps')}
              value={formatAmount(totals.reps)}
              {...change('reps')}
              theme={theme}
            />
          </>
        )}
      </View>

      {points.length > 0 && (
        <LineChart
          key={`${name}-${shown}`}
          title={title}
          summary={
            points.length > 1
              ? describeProgress(points.map(({ value }) => value), formatMeasure)
              : t('chart.barValue', {
                  name: measureLabels[shown],
                  value: formatMeasure(points[0].value),
                })
          }
          points={points}
          axis={axis}
          format={formatMeasure}
          color={color}
          theme={theme}
        >
          <ChipRow
            options={names.map((item) => ({ id: item, label: item }))}
            selected={name}
            theme={theme}
            onSelect={setExercise}
          />
          {measures.length > 1 && (
            <Segments
              options={measures.map((id) => ({ id, label: measureLabels[id] }))}
              selected={shown}
              theme={theme}
              onSelect={setMeasure}
            />
          )}
          {shown === 'max' && (
            <Text style={[styles.note, { color: theme.muted }]}>{t('workout.maxHint')}</Text>
          )}
        </LineChart>
      )}

      {totals.volume > 0 && (
        <BarChart
          title={t(month === null ? 'workout.monthsTitle' : 'workout.weeksTitle')}
          summary={t('chart.total', { amount: formatWeight(totals.volume) })}
          bars={volumeBars}
          format={formatWeight}
          color={color}
          theme={theme}
        />
      )}

      {recordsCard}

      <GroupBars
        title={t('workout.musclesTitle')}
        groups={muscles.filter(({ value }) => value > 0).sort((a, b) => b.value - a.value)}
        format={(value) => tp('workout.setsCount', value)}
        color={color}
        theme={theme}
      >
        {worked.length > 2 && <RadarChart axes={axes} color={color} theme={theme} />}
      </GroupBars>

      <GroupBars
        title={t('workout.typesTitle')}
        groups={getTypeCounts(workouts)}
        format={(value) => tp('workout.count', value)}
        color={color}
        theme={theme}
      />

      {comparison && (
        <RowsCard
          title={t('workout.compareTitle', { type: comparison.type })}
          note={t('workout.compareDays', {
            previous: formatShort(comparison.previousDay),
            last: formatShort(comparison.day),
          })}
          rows={comparison.exercises.flatMap((item) => {
            const format = (value: number) =>
              item.weighted ? formatWeight(value) : tp('workout.repsCount', value);
            const difference = Math.round((item.value - item.previous) * 100) / 100;
            // Yalnızca ilerleyen ve yerini koruyan hareketler yazılır.
            if (difference < 0) return [];
            return {
              name: item.name,
              value: difference === 0 ? t('workout.same') : `+${format(difference)}`,
              note: `${format(item.previous)} → ${format(item.value)}`,
            };
          })}
          theme={theme}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  note: { fontSize: 13 },
  strong: { fontSize: 15, fontWeight: '700' },
});

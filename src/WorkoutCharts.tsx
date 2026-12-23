import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import { BarChart } from './BarChart';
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
import type { Theme } from './theme';
import {
  compareLastSameType,
  getChange,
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
};

const SHORT_RECORDS = 5;

const formatWeight = (value: number) => `${formatAmount(value)} kg`;

/** Ağırlık antrenmanının özeti, gelişimi, rekorları ve dağılımları */
export function WorkoutCharts({ habit, title, year, month, today, empty, color, theme }: Props) {
  const { t, tp } = useT();
  const [exercise, setExercise] = useState<string | null>(null);
  const [measure, setMeasure] = useState<Measure>('max');
  const [allRecords, setAllRecords] = useState(false);

  const all = getWorkouts(habit);
  const records = getRecords(all);
  const shownRecords = allRecords ? records : records.slice(0, SHORT_RECORDS);
  const recordsCard = records.length > 0 && (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {t('workout.recordsTitle')}
        </Text>
        <Text style={[styles.note, { color: theme.muted }]}>{t('workout.recordsNote')}</Text>
      </View>
      {shownRecords.map(({ name, day, reps, weight }) => (
        <View key={name} accessible style={[styles.record, { borderTopColor: theme.subtle }]}>
          <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
          <View style={styles.recordTexts}>
            <Text style={[styles.strong, { color: theme.text }]}>
              {weight
                ? t('workout.record', { weight: formatWeight(weight), reps })
                : tp('workout.repsCount', reps)}
            </Text>
            <Text style={[styles.note, { color: theme.muted }]}>{formatDate(day)}</Text>
          </View>
        </View>
      ))}
      {records.length > SHORT_RECORDS && (
        <Pressable
          onPress={() => setAllRecords(!allRecords)}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={[styles.strong, { color: theme.text }]}>
            {t(allRecords ? 'workout.showLess' : 'workout.showAll')}
          </Text>
        </Pressable>
      )}
    </View>
  );
  if (empty) return recordsCard || null;

  const { current, previous } = getPeriods(year, month, today);
  const workouts = getWorkouts(habit, ...current);
  const totals = getTotals(habit, ...current);
  const before = getTotals(habit, ...previous);
  const amounts = getAmountSeries(habit, ...current);
  const buckets = getBuckets(year, month);
  const compares = before.workouts > 0;

  const change = (key: keyof typeof totals) => {
    const percent = getChange(totals[key], before[key]);
    if (percent === null) return {};
    if (percent === 0) return { note: t('workout.same') };
    const params = { percent: Math.abs(percent) };
    return percent > 0
      ? { note: t('workout.up', params), noteLabel: t('workout.upLabel', params) }
      : { note: t('workout.down', params), noteLabel: t('workout.downLabel', params) };
  };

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
      {compares && (
        <Text style={[styles.note, styles.center, { color: theme.muted }]}>
          {t('workout.compareNote', {
            start: month === null ? formatDate(previous[0]) : formatShort(previous[0]),
            end: month === null ? formatDate(previous[1]) : formatShort(previous[1]),
          })}
        </Text>
      )}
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
              ? t('workout.range', {
                  first: formatMeasure(points[0].value),
                  last: formatMeasure(points[points.length - 1].value),
                })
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chips}
          >
            {names.map((item) => {
              const active = item === name;
              return (
                <Pressable
                  key={item}
                  onPress={() => setExercise(item)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.chip, { backgroundColor: active ? theme.accent : theme.subtle }]}
                >
                  <Text style={[styles.chipText, { color: active ? theme.onAccent : theme.text }]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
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
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <View>
            <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
              {t('workout.compareTitle', { type: comparison.type })}
            </Text>
            <Text style={[styles.note, { color: theme.muted }]}>
              {t('workout.compareDays', {
                previous: formatShort(comparison.previousDay),
                last: formatShort(comparison.day),
              })}
            </Text>
          </View>
          {comparison.exercises.map((item) => {
            const format = (value: number) =>
              item.weighted ? formatWeight(value) : tp('workout.repsCount', value);
            const difference = Math.round((item.value - item.previous) * 100) / 100;
            return (
              <View key={item.name} accessible style={[styles.record, { borderTopColor: theme.subtle }]}>
                <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
                <View style={styles.recordTexts}>
                  <Text style={[styles.strong, { color: theme.text }]}>
                    {difference === 0
                      ? t('workout.same')
                      : `${difference > 0 ? '+' : '−'}${format(Math.abs(difference))}`}
                  </Text>
                  <Text style={[styles.note, { color: theme.muted }]}>
                    {`${format(item.previous)} → ${format(item.value)}`}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { borderRadius: 20, padding: 16, gap: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  note: { fontSize: 13 },
  center: { textAlign: 'center' },
  record: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  recordTexts: { alignItems: 'flex-end', flexShrink: 1 },
  name: { flex: 1, fontSize: 15 },
  strong: { fontSize: 15, fontWeight: '700' },
  // Seçenekler kartın kenarına kadar kayabilsin.
  chipScroll: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  chip: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  chipText: { fontSize: 14, fontWeight: '600' },
});

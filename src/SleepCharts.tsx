import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BarChart } from './BarChart';
import {
  CompareNote,
  describeProgress,
  describeRating,
  describeReached,
  formatRating,
  RATING_TICKS,
  RowsCard,
  type OwnChartsProps,
} from './chartParts';
import { getAmountSeries, getBuckets, round, toBars } from './charts';
import { formatDate, weekdayIndex, weekdayLabels } from './dates';
import { formatDuration } from './duration';
import { dailyTargetOn } from './goals';
import { GroupBars } from './GroupBars';
import { useT, type MessageKey } from './i18n';
import { LineChart, Sparkline } from './LineChart';
import { RangeChart } from './RangeChart';
import { Segments } from './Segments';
import {
  formatClock,
  getAverage,
  getBedSpread,
  getClockTicks,
  getExtreme,
  getNights,
  getQualityByHours,
  type SleepMeasure,
} from './sleep';
import { StatTile } from './StatTile';
import { getPeriods } from './workouts';

const MEASURES: SleepMeasure[] = ['hours', 'quality', 'bed', 'wake'];
/** Yatış saati ortalamadan en çok bu kadar oynuyorsa düzenlidir. */
const STEADY_MINUTES = 45;
const formatHours = (hours: number) => formatDuration(hours * 60);

/** Uykunun özeti, düzeni, gelişimi ve rekorları */
export function SleepCharts({
  habit,
  year,
  month,
  today,
  empty,
  dailyTargets,
  color,
  theme,
  pageTheme,
}: OwnChartsProps) {
  const { t, tp } = useT();
  const [selected, setSelected] = useState<SleepMeasure>('hours');

  const labels: Record<SleepMeasure, string> = {
    hours: t('sleep.measureHours'),
    quality: t('template.sleep.quality.label'),
    bed: t('sleep.measureBed'),
    wake: t('sleep.measureWake'),
  };
  const formats: Record<SleepMeasure, (value: number) => string> = {
    hours: formatHours,
    quality: formatRating,
    bed: formatClock,
    wake: formatClock,
  };

  // --- Rekorlar: tüm zamanlar ---
  const all = getNights(habit);
  const recordRow = (name: string, measure: SleepMeasure, sign: 1 | -1) => {
    const night = getExtreme(all, measure, sign);
    return night
      ? [{ name, value: formats[measure](night[measure]!), note: formatDate(night.day) }]
      : [];
  };
  const records = (
    <RowsCard
      title={t('workout.recordsTitle')}
      note={t('workout.recordsNote')}
      rows={[
        ...recordRow(t('sleep.longest'), 'hours', 1),
        ...recordRow(t('sleep.earliestBed'), 'bed', -1),
        ...recordRow(t('sleep.earliestWake'), 'wake', -1),
      ]}
      theme={theme}
    />
  );
  if (empty) return records;

  const { current, previous } = getPeriods(year, month, today);
  const nights = getNights(habit, ...current);
  const before = getNights(habit, ...previous);
  const buckets = getBuckets(year, month);
  const yearly = month === null;
  const amounts = getAmountSeries(habit, ...current);

  // --- Özet kutuları: ortalamalar ve önceki döneme göre dakika farkı ---
  // Yalnızca iyiye giden fark yazılır: daha uzun uyku, daha erken yatış ve kalkış.
  const describeGap = (measure: SleepMeasure, better: MessageKey, sign: 1 | -1, scale = 1) => {
    const [now, old] = [getAverage(nights, measure), getAverage(before, measure)];
    if (now === null || old === null) return undefined;
    const minutes = Math.round((now - old) * scale) * sign;
    if (minutes < 0) return undefined;
    return minutes === 0 ? t('workout.same') : t(better, { time: formatDuration(minutes) });
  };
  const tile = (measure: SleepMeasure, label: string, note: string | undefined) => {
    const value = getAverage(nights, measure);
    return (
      value !== null && (
        <StatTile label={label} value={formats[measure](value)} note={note} theme={theme}>
          {measure === 'hours' && (
            <Sparkline values={nights.flatMap(({ hours }) => hours ?? [])} color={color} />
          )}
        </StatTile>
      )
    );
  };
  const quality = getAverage(nights, 'quality');
  const notes = {
    hours: describeGap('hours', 'sleep.longer', 1, 60),
    quality: quality === null ? undefined : describeRating(quality, getAverage(before, 'quality')),
    bed: describeGap('bed', 'sleep.earlier', -1),
    wake: describeGap('wake', 'sleep.earlier', -1),
  };

  // --- Uyku düzeni: gece (yıllıkta ay ortalaması) başına bir çubuk ---
  const inBucket = ({ start, end }: { start: string; end: string }) =>
    nights.filter(({ day }) => day >= start && day <= end);
  const ranges = buckets.map((bucket) => {
    const items = inBucket(bucket).filter(
      ({ bed, wake }) => bed !== undefined && wake !== undefined,
    );
    const [start, end] = [getAverage(items, 'bed'), getAverage(items, 'wake')];
    const range = start === null || end === null ? null : { start, end };
    const text = range
      ? t('chart.barValue', {
          name: bucket.name,
          value: t('sleep.range', {
            bed: formatClock(range.start),
            wake: formatClock(range.end),
            time: formatDuration(range.end - range.start),
          }),
        })
      : bucket.name;
    return { axis: bucket.axis, name: bucket.name, range, text };
  });
  const edges = ranges.flatMap(({ range }) => (range ? [range.start, range.end] : []));
  const spread = getBedSpread(nights);

  // --- Gelişim çizgisi ---
  const available = MEASURES.filter((measure) => getAverage(nights, measure) !== null);
  const shown = available.includes(selected) ? selected : available[0];
  const format = formats[shown];
  const isClock = shown === 'bed' || shown === 'wake';
  const points = shown
    ? buckets.flatMap((bucket, i) => {
        const value = getAverage(inBucket(bucket), shown);
        return value === null ? [] : [{ at: i / (buckets.length - 1), name: bucket.name, value }];
      })
    : [];
  const hints = [
    describeProgress(points.map(({ value }) => value), format, isClock),
    yearly && t('move.monthHint'),
  ].filter(Boolean);
  const lineTicks = isClock
    ? getClockTicks(points.map(({ value }) => value))
    : shown === 'quality'
      ? RATING_TICKS
      : undefined;

  const slept = nights.filter(({ hours }) => hours !== undefined);
  const reached = Object.keys(amounts).filter((day) => {
    const target = dailyTargetOn(habit, day);
    return target !== undefined && amounts[day] >= target;
  }).length;

  // --- Haftanın günleri: ortalama ---
  const [names, axes] = [weekdayLabels('long'), weekdayLabels('short')];
  const weekdays = names.map((name, i) => ({
    name,
    axis: axes[i],
    value: round(getAverage(slept.filter(({ day }) => weekdayIndex(day) === i), 'hours') ?? 0),
  }));

  return (
    <>
      {Object.values(notes).some(Boolean) && (
        <CompareNote previous={previous} yearly={yearly} theme={pageTheme} />
      )}
      <View style={styles.tiles}>
        {tile('hours', t('sleep.average'), notes.hours)}
        {tile('quality', labels.quality, notes.quality)}
        {tile('bed', t('sleep.averageBed'), notes.bed)}
        {tile('wake', t('sleep.averageWake'), notes.wake)}
      </View>

      {edges.length > 0 && (
        <RangeChart
          title={t('sleep.schedule')}
          summary={
            spread !== null && spread <= STEADY_MINUTES
              ? t('sleep.steady', { time: formatDuration(spread) })
              : tp('sleep.nights', nights.length)
          }
          bars={ranges}
          ticks={getClockTicks(edges)}
          tickLabel={formatClock}
          color={color}
          theme={theme}
        />
      )}

      {points.length > 0 && (
        <LineChart
          key={shown}
          title={t('move.progress')}
          summary={hints.join(' · ')}
          points={points}
          axis={buckets.flatMap(({ axis }, i) =>
            axis ? [{ at: i / (buckets.length - 1), label: axis }] : [],
          )}
          format={format}
          ticks={lineTicks}
          tickLabel={isClock ? formatClock : undefined}
          inverted={isClock}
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
        </LineChart>
      )}

      {slept.length > 0 && dailyTargets && (
        <BarChart
          title={t('sleep.days')}
          summary={describeReached(reached, slept.length)}
          bars={toBars(buckets, amounts, 'sum')}
          target={dailyTargets}
          format={formatHours}
          color={color}
          theme={theme}
        />
      )}
      {slept.length > 0 && (
        <BarChart
          title={t('sleep.weekdays')}
          summary={t('sleep.weekdaysHint')}
          bars={weekdays}
          format={formatHours}
          color={color}
          theme={theme}
        />
      )}
      <GroupBars
        title={t('sleep.qualityByHours')}
        groups={getQualityByHours(nights).map(({ from, to, quality: value }) => ({
          name:
            from === 0
              ? t('sleep.under', { hours: to })
              : to === Infinity
                ? t('sleep.over', { hours: from })
                : t('sleep.between', { from, to }),
          value,
        }))}
        format={formatRating}
        max={5}
        color={color}
        theme={theme}
      />
      {records}
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});

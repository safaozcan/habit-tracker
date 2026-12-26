import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatAmount } from './amount';
import { BarChart } from './BarChart';
import {
  ChipRow,
  CompareNote,
  describeChange,
  describeProgress,
  describeRating,
  describeReached,
  formatRating,
  RATING_TICKS,
  RowsCard,
  type OwnChartsProps,
} from './chartParts';
import { getAmountSeries, getBuckets, getGroups, getMonthWeeks, toBars, type Bucket } from './charts';
import { formatDate, formatMonth, formatShort } from './dates';
import { formatDuration } from './duration';
import { dailyTargetOn } from './goals';
import { GroupBars } from './GroupBars';
import { useT, type MessageKey } from './i18n';
import { LineChart, Sparkline } from './LineChart';
import { formatRise, formatScore, MoodChart } from './MoodChart';
import { Segments } from './Segments';
import {
  average,
  getBestMonth,
  getBestWeek,
  getMoods,
  getSessionGroups,
  getSessions,
  getSessionTotals,
  minuteFactor,
  type Session,
  type SessionKeys,
} from './sessions';
import { StatTile } from './StatTile';
import { getTemplate } from './templates';
import { getPeriods } from './workouts';

/** Bu süreden uzun çubuklar saatle çizilir. */
const HOURS_FROM = 180;
const MAX_GROUPS = 6;

type Measure = 'minutes' | 'before' | 'rating';

/** Şablona göre değişen alanlar ve yazılar */
type Config = {
  keys: SessionKeys;
  count: MessageKey;
  groups: MessageKey;
  groupsNote: MessageKey;
};

const STUDY: Config = {
  keys: { group: 'subject', rating: 'focus' },
  count: 'session.count',
  groups: 'session.subjects',
  groupsNote: 'session.subjectsNote',
};

const MEDITATION: Config = {
  keys: { group: 'type', rating: 'after', before: 'before' },
  count: 'mood.sessions',
  groups: 'mood.types',
  groupsNote: 'mood.typesNote',
};

/** Ders, dil, müzik çalışmasının ve meditasyonun özeti, gelişimi, konuları ve rekorları */
export function SessionCharts({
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
  const { t } = useT();
  const { keys, ...texts } = habit.template === 'meditation' ? MEDITATION : STUDY;
  const [selected, setSelected] = useState<Measure>('minutes');
  const [group, setGroup] = useState<string | null>(null);

  const factor = minuteFactor(habit.unit);
  const formatUnits = (value: number) => formatDuration(value * factor);
  const { fields } = getTemplate(habit.template);
  const labelOf = (key: string | undefined) =>
    fields.flatMap((field) =>
      field.kind === 'rating' && field.key === key ? [field.shortLabel ?? field.label] : [],
    )[0];
  const yearly = month === null;

  // --- Tüm zamanlar: rekorlar ve konular ---
  const all = getSessions(habit, keys);
  const allAmounts = getAmountSeries(habit, '', '9999');
  const longest = all.reduce<Session | null>(
    (best, session) => (session.minutes > (best?.minutes ?? 0) ? session : best),
    null,
  );
  const [bestWeek, bestMonth] = [getBestWeek(allAmounts), getBestMonth(allAmounts)];
  const records = (
    <RowsCard
      title={t('workout.recordsTitle')}
      note={t('workout.recordsNote')}
      rows={[
        ...(longest
          ? [
              {
                name: t('session.longest'),
                value: formatDuration(longest.minutes),
                note: formatDate(longest.day),
              },
            ]
          : []),
        ...(bestWeek
          ? [
              {
                name: t('session.bestWeek'),
                value: formatUnits(bestWeek.value),
                note: t('move.weekRange', {
                  start: formatShort(bestWeek.start),
                  end: formatDate(bestWeek.end),
                }),
              },
            ]
          : []),
        ...(bestMonth
          ? [
              {
                name: t('session.bestMonth'),
                value: formatUnits(bestMonth.value),
                note: formatMonth(bestMonth.start),
              },
            ]
          : []),
      ]}
      theme={theme}
    />
  );
  const status = (
    <RowsCard
      title={t(texts.groups)}
      note={t(texts.groupsNote)}
      rows={getSessionGroups(all)
        .slice(0, MAX_GROUPS)
        .map(({ name, minutes, last, rating }) => ({
          name,
          value: formatDuration(minutes),
          note:
            rating === null
              ? t('session.last', { date: formatDate(last) })
              : t('session.lastRated', { date: formatDate(last), rating: formatRating(rating) }),
        }))}
      theme={theme}
    />
  );
  if (empty) {
    return (
      <>
        {records}
        {status}
      </>
    );
  }

  const { current, previous } = getPeriods(year, month, today);
  const sessions = getSessions(habit, keys, ...current);
  const totals = getSessionTotals(sessions);
  const before = getSessionTotals(getSessions(habit, keys, ...previous));
  const amounts = getAmountSeries(habit, ...current);
  const buckets = getBuckets(year, month);
  const spark = toBars(buckets, amounts, 'sum').flatMap(({ value }) => (value > 0 ? [value] : []));

  // --- Gelişim çizgisi ---
  const groups = getSessionGroups(sessions);
  const shownGroup = groups.some(({ name }) => name === group) ? group : null;
  const filtered = sessions.filter((item) => shownGroup === null || item.group === shownGroup);
  const measures = (['minutes', 'before', 'rating'] as const).filter((measure) =>
    filtered.some((item) => item[measure] !== undefined),
  );
  const shown = measures.includes(selected) ? selected : 'minutes';
  const measureLabels: Record<Measure, string> = {
    minutes: t('session.duration'),
    before: labelOf(keys.before),
    rating: labelOf(keys.rating),
  };
  const format = shown === 'minutes' ? formatDuration : formatRating;
  const points = buckets.flatMap(({ start, end, name }, i) => {
    const items = filtered.filter(({ day }) => day >= start && day <= end);
    const value = average(items.map((item) => item[shown]));
    return value === null ? [] : [{ at: i / (buckets.length - 1), name, value }];
  });
  const hints = [
    describeProgress(points.map(({ value }) => value), format),
    yearly && t('move.monthHint'),
  ].filter(Boolean);

  // --- Çubuklar: kısa süreler dakika, uzunlar saat ---
  const durationChart = (slots: Bucket[], titles: [string, string], target = false) => {
    const bars = toBars(slots, amounts, 'sum');
    const goals = target ? dailyTargets : undefined;
    const top = Math.max(...bars.map(({ value }) => value), ...(goals?.values ?? []).map(Number));
    const inHours = top * factor > HOURS_FROM;
    const scale = inHours ? factor / 60 : factor;
    const toMinutes = inHours ? 60 : 1;
    const reached = Object.keys(amounts).filter((day) => {
      const goal = dailyTargetOn(habit, day);
      return goal !== undefined && amounts[day] >= goal;
    }).length;
    return (
      <BarChart
        title={titles[inHours ? 1 : 0]}
        summary={
          goals
            ? describeReached(reached, sessions.length)
            : t('chart.total', { amount: formatDuration(totals.minutes) })
        }
        bars={bars.map((bar) => ({ ...bar, value: bar.value * scale }))}
        target={
          goals && {
            ...goals,
            values: goals.values.map((value) => (value === null ? null : value * scale)),
          }
        }
        format={(value) => formatDuration(value * toMinutes)}
        color={color}
        theme={theme}
      />
    );
  };

  const moods = getMoods(sessions);
  const [mood] = moods;
  const rise = mood ? formatRise(mood) : null;
  const ratingNote =
    totals.rating === null || rise ? undefined : describeRating(totals.rating, before.rating);
  const compares =
    (['minutes', 'count', 'average'] as const).some(
      (key) => describeChange(totals[key], before[key]).note,
    ) || ratingNote !== undefined;
  const textFields = fields.filter((field) => field.kind === 'text');

  return (
    <>
      {compares && <CompareNote previous={previous} yearly={yearly} theme={pageTheme} />}
      <View style={styles.tiles}>
        <StatTile
          label={t('session.total')}
          value={formatDuration(totals.minutes)}
          {...describeChange(totals.minutes, before.minutes)}
          theme={theme}
        >
          <Sparkline values={spark} color={color} />
        </StatTile>
        <StatTile
          label={t(texts.count)}
          value={formatAmount(totals.count)}
          {...describeChange(totals.count, before.count)}
          theme={theme}
        />
        <StatTile
          label={t('session.average')}
          value={formatDuration(totals.average)}
          {...describeChange(totals.average, before.average)}
          theme={theme}
        />
        {mood && rise && (
          <StatTile
            label={t('mood.change')}
            value={rise}
            note={t('mood.beforeAfter', {
              before: formatScore(mood.before),
              after: formatScore(mood.after),
            })}
            theme={theme}
          />
        )}
        {totals.rating !== null && !rise && (
          <StatTile
            label={labelOf(keys.rating)}
            value={formatRating(totals.rating)}
            note={ratingNote}
            theme={theme}
          />
        )}
      </View>

      {points.length > 0 && (
        <LineChart
          key={`${shown}-${shownGroup}`}
          title={t('move.progress')}
          summary={hints.join(' · ')}
          points={points}
          axis={buckets.flatMap(({ axis }, i) =>
            axis ? [{ at: i / (buckets.length - 1), label: axis }] : [],
          )}
          format={format}
          ticks={shown === 'minutes' ? undefined : RATING_TICKS}
          color={color}
          theme={theme}
        >
          {measures.length > 1 && (
            <Segments
              options={measures.map((id) => ({ id, label: measureLabels[id] }))}
              selected={shown}
              theme={theme}
              onSelect={setSelected}
            />
          )}
          {groups.length > 1 && (
            <ChipRow
              options={[
                { id: null, label: t('move.allTypes') },
                ...groups.map(({ name }) => ({ id: name, label: name })),
              ]}
              selected={shownGroup}
              theme={theme}
              onSelect={setGroup}
            />
          )}
        </LineChart>
      )}

      {sessions.length > 0 &&
        durationChart(
          yearly ? buckets : getMonthWeeks(year, month),
          yearly
            ? [t('session.monthsMinutes'), t('session.monthsHours')]
            : [t('session.weeksMinutes'), t('session.weeksHours')],
        )}
      {sessions.length > 0 &&
        dailyTargets &&
        durationChart(buckets, [t('session.daysMinutes'), t('session.daysHours')], true)}

      {textFields.map((field) => (
        <GroupBars
          key={field.key}
          title={field.groupLabel}
          groups={getGroups(habit, field.key, amounts)}
          format={formatUnits}
          color={color}
          theme={theme}
        />
      ))}
      <MoodChart moods={moods.slice(0, MAX_GROUPS)} color={color} theme={theme} />
      <GroupBars
        title={t('session.ratingBySubject')}
        groups={(keys.before ? [] : groups)
          .flatMap(({ name, rating }) => (rating === null ? [] : [{ name, value: rating }]))
          .sort((a, b) => b.value - a.value)
          .slice(0, MAX_GROUPS)}
        format={formatRating}
        max={5}
        color={color}
        theme={theme}
      />
      {status}
      {records}
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});

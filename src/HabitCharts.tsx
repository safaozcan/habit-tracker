import type { ComponentType } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import { BarChart } from './BarChart';
import type { OwnChartsProps } from './chartParts';
import {
  getAmountSeries,
  getBuckets,
  getDailyTargets,
  getDoneSeries,
  getFieldSeries,
  getGroups,
  getLongestStreak,
  getRange,
  getWeekdayBars,
  getWeeks,
  getWeekTargets,
  round,
  toBars,
  type Series,
  type Target,
} from './charts';
import { formatShort } from './dates';
import { getCardColors } from './habitColors';
import { GroupBars } from './GroupBars';
import { useT } from './i18n';
import { MoveCharts } from './MoveCharts';
import type { Palette } from './palettes';
import { SavingsCharts } from './SavingsCharts';
import { SessionCharts } from './SessionCharts';
import { SleepCharts } from './SleepCharts';
import { StatTile } from './StatTile';
import { getHabitStats } from './stats';
import type { Habit } from './storage';
import { getTemplate, type TemplateId } from './templates';
import type { Theme } from './theme';
import { unitLabel } from './units';
import { WorkoutCharts } from './WorkoutCharts';

type Props = {
  habit: Habit;
  year: number;
  /** 0-11; yılın tamamı için null */
  month: number | null;
  today: string;
  theme: Theme;
  palette: Palette;
};

const OWN_CHARTS: Partial<Record<TemplateId, ComponentType<OwnChartsProps>>> = {
  run: MoveCharts,
  walk: MoveCharts,
  study: SessionCharts,
  sleep: SleepCharts,
  meditation: SessionCharts,
  savings: SavingsCharts,
};

const sum = (series: Series) => round(Object.values(series).reduce((a, b) => a + b, 0));

/** Değeri birimiyle yazan işlev: 3 → "3 bardak" */
const withUnit = (unit: string) => (value: number) => `${formatAmount(value)} ${unitLabel(unit, value)}`;

/** Alışkanlığın bir aydaki ya da yıldaki verilerinin grafikleri */
export function HabitCharts({ habit, year, month, today, theme: appTheme, palette }: Props) {
  const { t, tp } = useT();
  const formatDays = (value: number) => tp('common.days', value);
  const buckets = getBuckets(year, month);
  const { start, end } = getRange(habit, buckets, today);
  const done = getDoneSeries(habit, start, end);
  const count = Object.keys(done).length;

  const amounts = getAmountSeries(habit, start, end);

  const { fields } = getTemplate(habit.template);
  const list = habit.skipAmount ? undefined : fields.find((field) => field.kind === 'list');
  const { unit } = habit;
  const { theme, mark: color } = getCardColors(habit.color, palette);
  const empty = count === 0 && Object.keys(amounts).length === 0;
  // Kendi grafikleri olan detay türleri
  const Own = habit.skipAmount ? undefined : OWN_CHARTS[habit.template];
  const special = Own ? (
    <Own
      key={`own-${year}-${month}`}
      habit={habit}
      year={year}
      month={month}
      today={today}
      empty={empty}
      dailyTargets={month === null ? undefined : getDailyTargets(habit, buckets)}
      color={color}
      theme={theme}
      pageTheme={appTheme}
    />
  ) : list && (
    <WorkoutCharts
      key={`workouts-${year}-${month}`}
      habit={habit}
      title={list.progressLabel}
      year={year}
      month={month}
      today={today}
      empty={empty}
      color={color}
      theme={theme}
      pageTheme={appTheme}
    />
  );

  if (empty) {
    return (
      <View style={styles.content}>
        <Text style={[styles.empty, { color: appTheme.muted }]}>{t('chart.empty')}</Text>
        {special}
      </View>
    );
  }

  const amountDays = Object.keys(amounts);
  const total = sum(amounts);
  const planned = getHabitStats(habit, start, end, today)?.planned;
  // Yeni dönemde çubuk seçimi sıfırlansın.
  const period = `${year}-${month}`;

  const tiles: { label: string; value: string; note?: string }[] = [
    {
      label: t('chart.tileDays'),
      value: String(count),
      note: planned ? t('chart.tilePlanned', { planned }) : undefined,
    },
    { label: t('chart.tileStreak'), value: tp('common.days', getLongestStreak(habit, start, end, today)) },
  ];
  // Kendi grafikleri olan türlerde toplam ve ortalama yerine kendi kutuları vardır.
  if (amountDays.length > 0 && !special) {
    const best = amountDays.reduce((a, b) => (amounts[b] > amounts[a] ? b : a));
    tiles.push(
      {
        label: t('chart.tileAverage'),
        value: `${formatAmount(Math.round((total / amountDays.length) * 10) / 10)} ${unitLabel(unit, total / amountDays.length)}`,
        note: t('chart.tileAverageNote'),
      },
      {
        label: t('chart.tileHighest'),
        value: withUnit(unit)(amounts[best]),
        note: formatShort(best),
      },
    );
  }

  const weeks = month === null ? null : getWeeks(buckets[0].start, buckets[buckets.length - 1].end);
  // Ayın ilk ve son haftası komşu aya taşabilir; hedefle kıyas için o günler de sayılır.
  const weekBars =
    weeks &&
    toBars(weeks, getDoneSeries(habit, weeks[0].start, weeks[weeks.length - 1].end), 'sum');

  // Günlük hedef yalnızca her çubuğun bir gün olduğu ay görünümünde anlamlıdır.
  const dailyTargets = month === null ? undefined : getDailyTargets(habit, buckets);

  const amountChart = (
    key: string,
    title: string,
    series: Series,
    chartUnit: string,
    target?: Target,
  ) => {
    const bars = toBars(buckets, series, 'sum');
    if (bars.every(({ value }) => value === 0)) return null;
    return (
      <BarChart
        key={`${key}-${period}`}
        title={title}
        summary={t('chart.total', { amount: withUnit(chartUnit)(sum(series)) })}
        bars={bars}
        target={target}
        format={withUnit(chartUnit)}
        color={color}
        theme={theme}
      />
    );
  };

  const fieldCharts = fields.map((field) => {
    if (habit.skipAmount || Own || field.kind === 'rating' || field.kind === 'clock') return null;
    if (field.kind === 'list') {
      // Haftalık toplam yukarıdadır; günlüğü yalnızca hedefle kıyas için gösterilir.
      return dailyTargets
        ? amountChart(field.key, field.totalLabel, amounts, unit, dailyTargets)
        : null;
    }
    if (field.kind === 'text') {
      return list ? null : (
        <GroupBars
          key={field.key}
          title={field.groupLabel}
          groups={getGroups(habit, field.key, amounts)}
          format={withUnit(unit)}
          color={color}
          theme={theme}
        />
      );
    }
    return field.primary
      ? amountChart(field.key, field.label, amounts, unit, dailyTargets)
      : amountChart(
          field.key,
          field.chartLabel ?? field.label,
          getFieldSeries(habit, field.key, start, end),
          field.unit ?? unit,
        );
  });

  return (
    <View style={styles.content}>
      {special}
      {special && fieldCharts}
      <View style={styles.tiles}>
        {tiles.map((tile) => (
          <StatTile key={tile.label} {...tile} theme={theme} />
        ))}
      </View>

      {weeks && weekBars ? (
        <BarChart
          key={`done-${period}`}
          title={t('chart.weeksTitle')}
          summary={t('chart.weeksHint')}
          bars={weekBars}
          format={formatDays}
          color={color}
          theme={theme}
          target={getWeekTargets(habit, weeks, start, end)}
        />
      ) : (
        <BarChart
          key={`done-${period}`}
          title={t('chart.monthsTitle')}
          summary={t('chart.total', { amount: tp('common.days', count) })}
          bars={toBars(buckets, done, 'sum')}
          format={formatDays}
          color={color}
          theme={theme}
        />
      )}

      {!special && fieldCharts}

      <BarChart
        key={`weekdays-${period}`}
        title={t('chart.weekdaysTitle')}
        summary={t('chart.weekdaysHint')}
        bars={getWeekdayBars(done)}
        format={withUnit('times')}
        color={color}
        theme={theme}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { fontSize: 16, lineHeight: 23, textAlign: 'center', paddingVertical: 48 },
  content: { gap: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});

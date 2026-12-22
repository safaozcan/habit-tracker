import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import { BarChart } from './BarChart';
import {
  getAmountSeries,
  getBuckets,
  getDailyTargets,
  getDoneSeries,
  getFieldSeries,
  getGroups,
  getLongestStreak,
  getProgress,
  getRange,
  getRatio,
  getWeekdayBars,
  getWeeks,
  getWeekTargets,
  round,
  toBars,
  type Progress,
  type Series,
  type Target,
} from './charts';
import { formatShort } from './dates';
import { getCardColors } from './habitColors';
import { useT } from './i18n';
import type { Palette } from './palettes';
import { getHabitStats } from './stats';
import type { Habit } from './storage';
import { getTemplate } from './templates';
import type { Theme } from './theme';
import { unitLabel } from './units';

type Props = {
  habit: Habit;
  year: number;
  /** 0-11; yılın tamamı için null */
  month: number | null;
  today: string;
  theme: Theme;
  palette: Palette;
};

const sum = (series: Series) => round(Object.values(series).reduce((a, b) => a + b, 0));

/** Değeri birimiyle yazan işlev: 3 → "3 bardak" */
const withUnit = (unit: string) => (value: number) => `${formatAmount(value)} ${unitLabel(unit, value)}`;

/** Alışkanlığın bir aydaki ya da yıldaki verilerinin grafikleri */
export function HabitCharts({ habit, year, month, today, theme: appTheme, palette }: Props) {
  const { t, tp } = useT();
  const [itemName, setItemName] = useState<string | null>(null);
  const formatDays = (value: number) => tp('common.days', value);
  const buckets = getBuckets(year, month);
  const { start, end } = getRange(habit, buckets, today);
  const done = getDoneSeries(habit, start, end);
  const count = Object.keys(done).length;

  const amounts = getAmountSeries(habit, start, end);

  if (count === 0 && Object.keys(amounts).length === 0) {
    return (
      <Text style={[styles.empty, { color: appTheme.muted }]}>
        {t('chart.empty')}
      </Text>
    );
  }

  const { fields, ratio } = getTemplate(habit.template);
  const { unit } = habit;
  const { theme, mark: color } = getCardColors(habit.color, palette, appTheme);
  const amountDays = Object.keys(amounts);
  const total = sum(amounts);
  const planned = getHabitStats(habit, start, end, today)?.planned;
  const tempo = getRatio(habit, start, end);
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
  if (amountDays.length > 0) {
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
  if (ratio && tempo) tiles.push({ label: ratio.label, value: tempo });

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

  const renderProgress = (title: string, items: Progress[]) => {
    const item = items.find(({ name }) => name === itemName) ?? items[0];
    if (!item) return null;
    const values = Object.values(item.series);
    const text = withUnit(item.unit);
    return (
      <BarChart
        key={`${item.name}-${period}`}
        title={title}
        summary={
          values.length > 1
            ? t('chart.progressRange', {
                label: item.label,
                first: text(values[0]),
                last: text(values[values.length - 1]),
              })
            : t('chart.progressSingle', { label: item.label, value: text(values[0]) })
        }
        bars={toBars(buckets, item.series, 'max')}
        format={text}
        color={color}
        theme={theme}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
        >
          {items.map(({ name }) => {
            const active = name === item.name;
            return (
              <Pressable
                key={name}
                onPress={() => setItemName(name)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.chip, { backgroundColor: active ? theme.accent : theme.subtle }]}
              >
                <Text style={[styles.chipText, { color: active ? theme.onAccent : theme.text }]}>
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </BarChart>
    );
  };

  const renderGroups = (title: string, groups: { name: string; value: number }[]) => {
    if (groups.length === 0) return null;
    const max = Math.max(...groups.map(({ value }) => value));
    return (
      <View key={title} style={[styles.card, { backgroundColor: theme.card }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]} accessibilityRole="header">
          {title}
        </Text>
        {groups.map(({ name, value }) => (
          <View key={name} accessible style={styles.group}>
            <View style={styles.groupTexts}>
              <Text style={[styles.groupName, { color: theme.text }]} numberOfLines={2}>
                {name}
              </Text>
              <Text style={[styles.groupValue, { color: theme.text }]}>
                {formatAmount(value)} {unitLabel(unit, value)}
              </Text>
            </View>
            <View
              style={[
                styles.groupBar,
                { backgroundColor: color, width: `${(value / max) * 100}%` },
              ]}
            />
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.content}>
      <View style={styles.tiles}>
        {tiles.map(({ label, value, note }) => (
          <View key={label} accessible style={[styles.tile, { backgroundColor: theme.card }]}>
            <Text style={[styles.tileLabel, { color: theme.muted }]}>{label}</Text>
            <Text style={[styles.tileValue, { color: theme.text }]}>{value}</Text>
            {note && <Text style={[styles.tileLabel, { color: theme.muted }]}>{note}</Text>}
          </View>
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

      {fields.map((field) => {
        if (habit.skipAmount) return null;
        if (field.kind === 'list') {
          return [
            amountChart(field.key, field.totalLabel, amounts, unit, dailyTargets),
            <View key="progress">
              {renderProgress(field.progressLabel, getProgress(habit, field, start, end))}
            </View>,
          ];
        }
        if (field.kind === 'text') {
          return renderGroups(field.groupLabel, getGroups(habit, field.key, amounts));
        }
        return field.primary
          ? amountChart(field.key, field.label, amounts, unit, dailyTargets)
          : amountChart(
              field.key,
              field.label,
              getFieldSeries(habit, field.key, start, end),
              field.unit ?? unit,
            );
      })}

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
  tile: { flexGrow: 1, flexBasis: '40%', borderRadius: 20, padding: 16, gap: 2 },
  tileLabel: { fontSize: 13 },
  tileValue: { fontSize: 20, fontWeight: '700' },
  card: { borderRadius: 20, padding: 16, gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  group: { gap: 6 },
  groupTexts: { flexDirection: 'row', gap: 12 },
  groupName: { flex: 1, fontSize: 15 },
  groupValue: { fontSize: 15, fontWeight: '600' },
  groupBar: { height: 8, minWidth: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  // Seçenekler kartın kenarına kadar kayabilsin.
  chipScroll: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  chip: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  chipText: { fontSize: 14, fontWeight: '600' },
});

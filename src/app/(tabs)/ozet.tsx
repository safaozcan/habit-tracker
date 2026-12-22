import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatMonthYear } from '../../dates';
import { DaySheet } from '../../DaySheet';
import { useHabits } from '../../HabitsContext';
import { HabitStripRow } from '../../HabitStripRow';
import { DaySquares, MonthBars } from '../../HabitStrips';
import { InsightCards } from '../../InsightCards';
import { MonthCalendar } from '../../MonthCalendar';
import {
  getActiveDays,
  getDayRates,
  getInsights,
  getMonthComparison,
  getMonthSummaries,
  getYearComparison,
  getYearInsights,
  inMonth,
  inYear,
  withAccusative,
} from '../../periodSummary';
import {
  firstDay,
  getHabitStats,
  getOverallPercent,
  monthRange,
  yearRange,
} from '../../stats';
import { Segments } from '../../Segments';
import type { Habit } from '../../storage';
import { YearGrid } from '../../YearGrid';
import { YearTrend } from '../../YearTrend';
import { habitName } from '../../habitName';

type Mode = 'month' | 'year';

/** Sayfanın yan boşluğu */
const SIDE = 20;

// İki düğmenin dokunma alanları birbirine binmesin.
const HIDDEN_SLOP = { top: 14, bottom: 14, left: 10, right: 10 };

export default function SummaryScreen() {
  const insets = useSafeAreaInsets();
  const { allHabits, setHidden, removeHabit, today, theme, palette } = useHabits();
  const habits = useMemo(() => allHabits.filter((habit) => !habit.hidden), [allHabits]);
  const hiddenHabits = allHabits.filter((habit) => habit.hidden);
  const [showHidden, setShowHidden] = useState(false);
  const [mode, setMode] = useState<Mode>('month');
  // Seçili ay tek sayı olarak tutulur: yıl * 12 + ay. null ise içinde bulunulan ay.
  const [selected, setSelected] = useState<number | null>(null);
  const [sheet, setSheet] = useState({ visible: false, day: today });

  const toIndex = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;
  const current = toIndex(today);
  const earliest = habits.reduce((min, habit) => Math.min(min, toIndex(firstDay(habit))), current);
  const index = Math.max(earliest, Math.min(selected ?? current, current));
  const year = Math.floor(index / 12);
  const month = index % 12;

  const step = mode === 'month' ? 1 : 12;
  const currentYear = Math.floor(current / 12);
  const canGoBack = mode === 'month' ? index > earliest : year > Math.floor(earliest / 12);
  const canGoForward = mode === 'month' ? index < current : year < currentYear;
  const isCurrent = !canGoForward;

  const [start, end] = mode === 'month' ? monthRange(year, month) : yearRange(year);
  const items = useMemo(
    () =>
      habits.flatMap((habit) => {
        const stats = getHabitStats(habit, start, end, today);
        return stats ? [{ habit, stats }] : [];
      }),
    [habits, start, end, today],
  );

  const summary = useMemo(() => {
    if (items.length === 0) return null;
    const percent = getOverallPercent(items.map((item) => item.stats));
    const rates = getDayRates(habits, start, end, today);
    if (mode === 'year') {
      const isFirstWeek = start <= today && today <= `${year}-01-07`;
      return {
        mode,
        percent,
        rates,
        months: getMonthSummaries(habits, rates, year, today),
        activeDays: getActiveDays(rates),
        comparison: getYearComparison(habits, year, today, percent),
        // Birkaç günlük veriden sonuç çıkarılmaz.
        insights: isFirstWeek ? null : getYearInsights(habits, items, rates, year, today),
      };
    }
    return {
      mode,
      percent,
      rates,
      days: rates.map(({ day }) => day),
      comparison: getMonthComparison(habits, year, month, today, percent),
      // Tek günlük veriden sonuç çıkarılmaz.
      insights: start === today ? null : getInsights(items, rates, start, end, today),
    };
  }, [mode, habits, items, year, month, start, end, today]);

  const openMonth = (selectedMonth: number) => {
    setSelected(year * 12 + selectedMonth);
    setMode('month');
  };

  const arrow = (direction: -1 | 1, enabled: boolean) => (
    <Pressable
      onPress={() => setSelected(index + direction * step)}
      disabled={!enabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled }}
      accessibilityLabel={direction < 0 ? 'Önceki dönem' : 'Sonraki dönem'}
      style={[styles.arrow, { backgroundColor: theme.card }, !enabled && styles.disabled]}
    >
      <Ionicons
        name={direction < 0 ? 'chevron-back' : 'chevron-forward'}
        size={20}
        color={theme.text}
      />
    </Pressable>
  );

  const periodName = mode === 'year' ? inYear(year) : isCurrent ? 'Bu ay' : inMonth(month);

  const header = (
    <View style={styles.header}>
      <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        Özet
      </Text>

      <Segments
        options={[
          { id: 'month', label: 'Aylık' },
          { id: 'year', label: 'Yıllık' },
        ]}
        selected={mode}
        theme={theme}
        onSelect={setMode}
      />

      <View style={styles.period}>
        {arrow(-1, canGoBack)}
        <Text style={[styles.periodText, { color: theme.text }]}>
          {mode === 'month' ? formatMonthYear(month, year) : year}
        </Text>
        {arrow(1, canGoForward)}
      </View>

      {summary && (
        <>
          <View style={styles.sentence}>
            <Text style={[styles.sentenceText, { color: theme.text }]}>
              {periodName} hedeflerinin %{withAccusative(summary.percent)}{' '}
              tuttun
            </Text>
            {summary.comparison && (
              <Text style={[styles.comparison, { color: theme.text }]}>
                {summary.comparison.text}
              </Text>
            )}
            {summary.comparison?.note && (
              <Text style={[styles.note, { color: theme.muted }]}>{summary.comparison.note}</Text>
            )}
            {summary.mode === 'year' && summary.activeDays > 0 && (
              <Text style={[styles.comparison, { color: theme.text }]}>
                Yılın {summary.activeDays} gününde en az bir alışkanlık yaptın
              </Text>
            )}
          </View>
          {summary.mode === 'year' ? (
            <>
              <YearGrid
                rates={summary.rates}
                months={summary.months}
                today={today}
                theme={theme}
                margin={SIDE * 2}
                onSelectMonth={openMonth}
              />
              <YearTrend months={summary.months} theme={theme} onSelectMonth={openMonth} />
            </>
          ) : (
            <MonthCalendar
              rates={summary.rates}
              today={today}
              theme={theme}
              onSelect={(day) => setSheet({ visible: true, day })}
            />
          )}
          {summary.insights && (
            <InsightCards insights={summary.insights} period={summary.mode} theme={theme} />
          )}
        </>
      )}
    </View>
  );

  const confirmRemove = (habit: Habit) => {
    const count = Object.keys({ ...habit.done, ...habit.partial }).length;
    const records = count > 0 ? ` ve ${count} günlük kaydı` : '';
    Alert.alert(
      'Tamamen silinsin mi?',
      `“${habitName(habit)}”${records} telefondan kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Tamamen sil', style: 'destructive', onPress: () => removeHabit(habit.id) },
      ],
      { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
    );
  };

  const footer = hiddenHabits.length > 0 && (
    <View style={styles.hidden}>
      <Pressable
        onPress={() => setShowHidden(!showHidden)}
        accessibilityRole="button"
        accessibilityState={{ expanded: showHidden }}
        style={styles.hiddenToggle}
      >
        <Text style={[styles.hiddenTitle, { color: theme.muted }]}>
          Gizlenen alışkanlıklar ({hiddenHabits.length})
        </Text>
        <Ionicons name={showHidden ? 'chevron-up' : 'chevron-down'} size={16} color={theme.muted} />
      </Pressable>
      {showHidden &&
        hiddenHabits.map((habit) => (
          <View key={habit.id} style={[styles.hiddenRow, { backgroundColor: theme.card }]}>
            <Text style={[styles.hiddenName, { color: theme.text }]} numberOfLines={1}>
              {habit.emoji} {habitName(habit)}
            </Text>
            <View style={styles.hiddenActions}>
              <Pressable
                onPress={() => setHidden(habit.id, false)}
                hitSlop={HIDDEN_SLOP}
                accessibilityRole="button"
                accessibilityLabel={`${habitName(habit)} alışkanlığını özetlerde göster`}
              >
                <Text style={[styles.show, { color: theme.text }]}>Göster</Text>
              </Pressable>
              <Pressable
                onPress={() => confirmRemove(habit)}
                hitSlop={HIDDEN_SLOP}
                accessibilityRole="button"
                accessibilityLabel={`${habitName(habit)} alışkanlığını tamamen sil`}
              >
                <Text style={[styles.show, { color: theme.danger }]}>Tamamen sil</Text>
              </Pressable>
            </View>
          </View>
        ))}
    </View>
  );

  return (
    <>
      <FlatList
        data={items}
        keyExtractor={(item) => item.habit.id}
        ListHeaderComponent={header}
        ListFooterComponent={footer || undefined}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.muted }]}>
            {habits.length === 0
              ? 'Özet için önce Bugün sekmesinden bir alışkanlık ekle.'
              : 'Bu dönemde takip edilen alışkanlık yok.'}
          </Text>
        }
        renderItem={({ item: { habit, stats } }) => {
          const openHistory = () =>
            router.push({
              pathname: '/gecmis/[id]',
              params: {
                id: habit.id,
                ay: `${year}-${String(month + 1).padStart(2, '0')}`,
                grafik: mode === 'month' ? 'ay' : 'yil',
              },
            });
          return (
            <HabitStripRow
              habit={habit}
              stats={stats}
              theme={theme}
              palette={palette}
              onPress={openHistory}
              onHide={() => setHidden(habit.id, true)}
            >
              {summary?.mode === 'month' ? (
                <DaySquares
                  habit={habit}
                  days={summary.days}
                  today={today}
                  theme={theme}
                  palette={palette}
                />
              ) : (
                <MonthBars habit={habit} year={year} today={today} theme={theme} palette={palette} />
              )}
            </HabitStripRow>
          );
        }}
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 16 }]}
      />
      <DaySheet
        visible={sheet.visible}
        habits={habits}
        day={sheet.day}
        today={today}
        theme={theme}
        onClose={() => setSheet((current) => ({ ...current, visible: false }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: SIDE, paddingBottom: 24, gap: 12 },
  header: { gap: 16, marginBottom: 8 },
  title: { fontSize: 34, fontWeight: '800' },
  period: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  periodText: { fontSize: 18, fontWeight: '700' },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  hidden: { gap: 8 },
  hiddenToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  hiddenTitle: { fontSize: 14, fontWeight: '600' },
  // Dar ekranda ya da büyük yazıda düğmeler adın altına iner.
  hiddenRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 12,
    rowGap: 14,
    borderRadius: 16,
    padding: 16,
  },
  hiddenActions: { flexDirection: 'row', gap: 24 },
  hiddenName: { flexGrow: 1, flexShrink: 1, flexBasis: 130, fontSize: 16, fontWeight: '600' },
  show: { fontSize: 14, fontWeight: '700' },
  sentence: { gap: 4 },
  sentenceText: { fontSize: 24, fontWeight: '800', lineHeight: 30 },
  comparison: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
  empty: { fontSize: 16, textAlign: 'center', paddingTop: 64 },
});

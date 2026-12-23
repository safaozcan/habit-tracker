import { StyleSheet, View } from 'react-native';

import { isDone, monthNames } from './dates';
import { isExpected } from './goals';
import { getCardColors } from './habitColors';
import type { Palette } from './palettes';
import { firstDay, getHabitStats, lastDay, monthRange } from './stats';
import type { Habit } from './storage';
import type { Theme } from './theme';

const BAR_AREA = 24;

type Props = { habit: Habit; today: string; theme: Theme; palette: Palette };

/** Ayın günleri; yapılanlar alışkanlığın renginde. days: ayın bütün günleri, sırayla */
export function DaySquares({ habit, days, today, theme, palette }: Props & { days: string[] }) {
  const { mark, track } = getCardColors(habit.color, palette, theme);
  const first = firstDay(habit);
  const last = lastDay(habit, today);
  return (
    <View style={styles.days}>
      {days.map((day) => {
        const done = isDone(habit.done, day);
        const tracked = first <= day && day <= last && (done || isExpected(habit, day));
        const color = done ? mark : track;
        return (
          <View
            key={day}
            style={[
              styles.square,
              // Gelecek, takip dışı ve plansız günler yalnızca çerçevedir.
              tracked ? { backgroundColor: color } : { borderWidth: 1, borderColor: track },
            ]}
          />
        );
      })}
    </View>
  );
}

/** Yılın aylarında yapılan gün sayıları. Ölçek hep aynı: tam yükseklik 31 gün. */
export function MonthBars({ habit, year, today, theme, palette }: Props & { year: number }) {
  const { mark, track } = getCardColors(habit.color, palette, theme);
  return (
    <View style={styles.months}>
      {monthNames().map((name, month) => {
        const stats = getHabitStats(habit, ...monthRange(year, month), today);
        return (
          <View key={name} style={styles.month}>
            {stats && stats.count > 0 && (
              <View
                style={[
                  styles.bar,
                  { backgroundColor: mark, height: Math.max(2, (stats.count / 31) * BAR_AREA) },
                ]}
              />
            )}
            {/* Takip edilmeyen ayların zemini çizilmez. */}
            <View style={[styles.base, stats && { backgroundColor: track }]} />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', gap: 1.5 },
  square: { flex: 1, height: 10, borderRadius: 2 },
  months: { flexDirection: 'row', gap: 3 },
  month: { flex: 1, height: BAR_AREA + 3, justifyContent: 'flex-end' },
  bar: { borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  base: { height: 2, marginTop: 1 },
});

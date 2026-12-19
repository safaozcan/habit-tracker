import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import {
  dayNumber,
  dayShort,
  formatLong,
  getStreak,
  getWeekCount,
  getWeeklyStreak,
  lastSevenDays,
} from './dates';
import type { Habit } from './storage';
import type { Theme } from './theme';

type Props = {
  habit: Habit;
  today: string;
  theme: Theme;
  /** Bugünü işaretler; gerekiyorsa önce miktar sorulur. */
  onMark: () => void;
  onEdit: () => void;
};

export function HabitCard({ habit, today, theme, onMark, onEdit }: Props) {
  const todayAmount = habit.done[today];
  const doneToday = Boolean(todayAmount);
  const streak = getStreak(habit.done, today);
  const weekCount = getWeekCount(habit.done, today);
  const weeklyStreak = getWeeklyStreak(habit.done, today, habit.weeklyTarget);
  const streakText = [
    streak > 0 && `🔥 ${streak} gün`,
    weeklyStreak > 0 && `🏆 ${weeklyStreak} hafta`,
  ]
    .filter(Boolean)
    .join('  ·  ');

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.row}>
        <Pressable
          onPress={onMark}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: doneToday }}
          accessibilityLabel={`${habit.name}, bugün yapıldı`}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        >
          <View style={[styles.emojiBox, { backgroundColor: habit.color + '26' }]}>
            <Text style={styles.emoji}>{habit.emoji}</Text>
          </View>
          <View style={styles.texts}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
              {habit.name}
            </Text>
            <Text style={[styles.detail, { color: theme.muted }]}>
              Bu hafta {weekCount}/{habit.weeklyTarget} gün
              {weekCount >= habit.weeklyTarget ? ' ✓' : ''}
            </Text>
            {streakText !== '' && (
              <Text style={[styles.detail, styles.streak, { color: theme.text }]}>
                {streakText}
              </Text>
            )}
            {doneToday && !habit.skipAmount && (
              <Text style={[styles.detail, { color: theme.muted }]}>
                Bugün: {formatAmount(todayAmount)} {habit.unit}
              </Text>
            )}
          </View>
          <View
            style={[
              styles.check,
              { borderColor: habit.color },
              doneToday && { backgroundColor: habit.color },
            ]}
          >
            {doneToday && <Text style={styles.checkMark}>✓</Text>}
          </View>
        </Pressable>
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`${habit.name} alışkanlığını düzenle`}
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
        >
          <Text style={[styles.moreText, { color: theme.muted }]}>⋮</Text>
        </Pressable>
      </View>

      <View style={styles.week}>
        {lastSevenDays(today).map((day) => {
          const done = Boolean(habit.done[day]);
          const isToday = day === today;
          return (
            <View
              key={day}
              style={styles.day}
              accessible
              accessibilityLabel={`${formatLong(day)}: ${
                !done
                  ? 'yapılmadı'
                  : habit.skipAmount
                    ? 'yapıldı'
                    : `${formatAmount(habit.done[day])} ${habit.unit}`
              }`}
            >
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.dayName,
                  { color: isToday ? theme.text : theme.muted },
                  isToday && styles.bold,
                ]}
              >
                {dayShort(day)}
              </Text>
              <View
                style={[
                  styles.dayCircle,
                  { backgroundColor: done ? habit.color : theme.subtle },
                  isToday && { borderWidth: 2, borderColor: habit.color },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={1.2}
                  style={[styles.dayNumber, { color: done ? '#FFFFFF' : theme.muted }]}
                >
                  {dayNumber(day)}
                </Text>
              </View>
              {!habit.skipAmount && (
                <Text
                  maxFontSizeMultiplier={1.2}
                  numberOfLines={1}
                  style={[styles.dayAmount, { color: theme.muted }]}
                >
                  {done ? formatAmount(habit.done[day]) : ' '}
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.6 },
  emojiBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 24 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '600' },
  detail: { fontSize: 14 },
  streak: { fontWeight: '600' },
  check: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  more: { width: 32, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontSize: 22, fontWeight: '700' },
  week: { flexDirection: 'row', marginHorizontal: -8 },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  dayName: { fontSize: 12 },
  bold: { fontWeight: '700' },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: { fontSize: 13, fontWeight: '600' },
  dayAmount: { fontSize: 11 },
});

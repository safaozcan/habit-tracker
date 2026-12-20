import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import type { CardPart } from './cardParts';
import {
  dayNumber,
  dayShort,
  formatLong,
  formatShort,
  getStreak,
  getWeekCount,
  getWeeklyStreak,
  isDone,
  lastSevenDays,
} from './dates';
import { getCardColors } from './habitColors';
import { getCheckColors, type Palette } from './palettes';
import { getDailyGoal, getDaySummary } from './records';
import type { Habit } from './storage';
import { getTemplate } from './templates';
import type { Theme } from './theme';

type Props = {
  habit: Habit;
  today: string;
  /** Ana ekranda seçili gün; işaret ve detaylar bu güne yazılır. */
  day: string;
  theme: Theme;
  palette: Palette;
  hiddenParts: CardPart[];
  /** Seçili günü işaretler ya da işaretini kaldırır. */
  onMark: () => void;
  onDetails: () => void;
  onHistory: () => void;
  /** Sürükleyemeyen ekran okuyucu kullanıcıları için: kartı bir sıra taşır. */
  onMove: (direction: -1 | 1) => void;
};

export function HabitCard({
  habit,
  today,
  day: selectedDay,
  theme: appTheme,
  palette,
  hiddenParts,
  onMark,
  onDetails,
  onHistory,
  onMove,
}: Props) {
  const { theme, mark, onMark: onMarkColor, tint } = getCardColors(habit.color, palette, appTheme);
  const check = getCheckColors(palette, appTheme.dark);
  const shows = (part: CardPart) => !hiddenParts.includes(part);
  const showHistory = shows('history');
  const showDetails = shows('details') && !habit.skipAmount;
  const done = isDone(habit.done, selectedDay);
  const summary = getDaySummary(habit, selectedDay);
  const goal = getDailyGoal(habit, selectedDay);
  // Detay yoksa özet zaten yalnızca miktardır; hedefle birlikte tek satırda yazılır.
  const dayText = habit.details?.[selectedDay] ? summary : (goal ?? summary);
  const isPast = selectedDay !== today;
  const { noun } = getTemplate(habit.template);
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
    // Ekran okuyucu kartı tek parça saymasın, içindeki düğmeleri ayrı ayrı görsün.
    <Pressable
      accessible={false}
      onPress={onHistory}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: theme.card },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.row}>
        <Pressable
          onPress={onHistory}
          accessibilityRole="button"
          accessibilityHint="Kayıtları açar"
          accessibilityActions={[
            { name: 'up', label: 'Yukarı taşı' },
            { name: 'down', label: 'Aşağı taşı' },
          ]}
          onAccessibilityAction={({ nativeEvent }) =>
            onMove(nativeEvent.actionName === 'up' ? -1 : 1)
          }
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        >
          <View style={[styles.emojiBox, { backgroundColor: tint }]}>
            <Text style={styles.emoji}>{habit.emoji}</Text>
          </View>
          <View style={styles.texts}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
              {habit.name}
            </Text>
            {shows('week') && (
              <Text style={[styles.detail, { color: theme.muted }]}>
                Bu hafta {weekCount}/{habit.weeklyTarget} gün
                {weekCount >= habit.weeklyTarget ? ' ✓' : ''}
              </Text>
            )}
            {shows('streak') && streakText !== '' && (
              <Text style={[styles.detail, styles.streak, { color: theme.text }]}>
                {streakText}
              </Text>
            )}
            {shows('today') && dayText && (
              <Text style={[styles.detail, { color: theme.muted }]}>
                {isPast ? formatShort(selectedDay) : 'Bugün'}: {dayText}
              </Text>
            )}
            {shows('today') && goal && goal !== dayText && (
              <Text style={[styles.detail, { color: theme.muted }]}>Günlük hedef: {goal}</Text>
            )}
          </View>
        </Pressable>
        <Pressable
          onPress={onMark}
          hitSlop={{ top: 12, bottom: 12, left: 12 }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={`${habit.name}, ${isPast ? formatLong(selectedDay) : 'bugün'} yapıldı`}
          style={({ pressed }) => [
            styles.check,
            { borderColor: mark },
            done && { backgroundColor: check.color, borderColor: check.color },
            pressed && styles.pressed,
          ]}
        >
          {done && <Text style={[styles.checkMark, { color: check.onColor }]}>✓</Text>}
        </Pressable>
      </View>

      {shows('days') && (
        <Pressable
          onPress={onHistory}
          accessibilityRole="button"
          accessibilityLabel={`${habit.name}: bu hafta ${weekCount} gün yapıldı. Geçmişi aç`}
          style={({ pressed }) => [styles.week, pressed && styles.pressed]}
        >
          {lastSevenDays(today).map((day) => {
            const done = isDone(habit.done, day);
            const isToday = day === today;
            return (
              <View key={day} style={styles.day}>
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
                    { backgroundColor: done ? mark : theme.subtle },
                    isToday && { borderWidth: 2, borderColor: mark },
                  ]}
                >
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={[styles.dayNumber, { color: done ? onMarkColor : theme.muted }]}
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
                    {habit.done[day] ? formatAmount(habit.done[day]) : ' '}
                  </Text>
                )}
              </View>
            );
          })}
        </Pressable>
      )}

      {(showHistory || showDetails) && (
        <View style={styles.footer}>
          {showHistory && (
            <Pressable
              onPress={onHistory}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`${habit.name} geçmişi`}
            >
              <Text style={[styles.link, { color: theme.muted }]}>Geçmiş</Text>
            </Pressable>
          )}
          {showDetails && (
            <Pressable
              onPress={onDetails}
              style={styles.detailsLink}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`${habit.name}: ${noun} ${summary ? 'düzenle' : 'ekle'}`}
            >
              <Text style={[styles.link, { color: theme.text }]}>
                {summary ? `${noun}ı düzenle` : `+ ${noun} ekle`}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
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
    marginLeft: 12,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { fontSize: 18, fontWeight: '700' },
  footer: { flexDirection: 'row' },
  detailsLink: { marginLeft: 'auto' },
  link: { fontSize: 15, fontWeight: '600' },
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

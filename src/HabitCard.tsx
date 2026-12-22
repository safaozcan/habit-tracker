import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import type { CardPart } from './cardParts';
import { CardFill } from './CardFill';
import { CheckButton } from './CheckButton';
import { DayCircle } from './DayCircle';
import {
  countWeek,
  dayShort,
  formatLong,
  formatShort,
  isDone,
  weekDays,
  weekStart,
} from './dates';
import { formatWeekdays, getWeekTarget, isPaused } from './goals';
import { getCardColors } from './habitColors';
import { useT } from './i18n';
import { getCheckColors, type Palette } from './palettes';
import { getQuickStep } from './quickAdd';
import { getAmount, getDailyGoal, getDaySummary, getProgress } from './records';
import { getStreak, getWeeklyStreak } from './stats';
import type { Habit } from './storage';
import type { Theme } from './theme';
import { unitLabel } from './units';
import { habitName } from './habitName';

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
  /** Seçili günün miktarına ekler. */
  onAdd: (step: number) => void;
  onHistory: () => void;
  /** Sürükleyemeyen ekran okuyucu kullanıcıları için: kartı bir sıra taşır. Yoksa kart taşınamaz. */
  onMove?: (direction: -1 | 1) => void;
};

export function HabitCard({
  habit,
  today,
  day: selectedDay,
  theme: appTheme,
  palette,
  hiddenParts,
  onMark,
  onAdd,
  onHistory,
  onMove,
}: Props) {
  const { t, tp } = useT();
  const colors = getCardColors(habit.color, palette, appTheme);
  const { theme, mark, onMark: onMarkColor, tint, fill } = colors;
  const check = getCheckColors(palette, appTheme.dark);
  const shows = (part: CardPart) => !hiddenParts.includes(part);
  const done = isDone(habit.done, selectedDay);
  const summary = getDaySummary(habit, selectedDay);
  const goal = getDailyGoal(habit, selectedDay);
  // Detay yoksa özet zaten yalnızca miktardır; hedefle birlikte tek satırda yazılır.
  const dayText = habit.details?.[selectedDay] ? summary : (goal ?? summary);
  const isPast = selectedDay !== today;
  const note = habit.notes?.[selectedDay];
  const progress = getProgress(habit, selectedDay);
  // Günlük hedef tamamlanınca eklenecek bir şey kalmaz.
  const quickStep = done ? null : getQuickStep(habit, selectedDay);
  const streak = getStreak(habit, today);
  // Yazı ve daireler seçili günün haftasını gösterir; ikisi birbirini hep tutar.
  const monday = weekStart(selectedDay);
  const isThisWeek = monday === weekStart(today);
  const weekCount = countWeek(habit.done, monday);
  const weekTarget = getWeekTarget(habit, monday);
  const paused = isPaused(habit, selectedDay);
  const weeklyStreak = getWeeklyStreak(habit, today);
  const streakText = [
    streak > 0 && `🔥 ${tp('common.days', streak)}`,
    weeklyStreak > 0 && `🏆 ${tp('common.weeks', weeklyStreak)}`,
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
      {progress !== null && <CardFill progress={progress} color={fill} radius={CARD_RADIUS} />}
      <View style={styles.row}>
        <Pressable
          onPress={onHistory}
          accessibilityRole="button"
          accessibilityHint={t('card.opensHistory')}
          accessibilityActions={
            onMove && [
              { name: 'up', label: t('card.moveUp') },
              { name: 'down', label: t('card.moveDown') },
            ]
          }
          onAccessibilityAction={({ nativeEvent }) =>
            onMove?.(nativeEvent.actionName === 'up' ? -1 : 1)
          }
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        >
          <View style={[styles.emojiBox, { backgroundColor: tint }]}>
            <Text style={styles.emoji}>{habit.emoji}</Text>
          </View>
          <View style={styles.texts}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
              {habitName(habit)}
            </Text>
            {paused && (
              <Text style={[styles.detail, styles.streak, { color: theme.text }]}>
                {t('card.paused')}
              </Text>
            )}
            {shows('week') && !paused && (
              <Text style={[styles.detail, { color: theme.muted }]}>
                {tp(
                  isThisWeek ? 'card.weekProgress' : 'card.otherWeekProgress',
                  weekTarget > 0 ? weekTarget : weekCount,
                  { value: weekTarget > 0 ? `${weekCount}/${weekTarget}` : weekCount },
                )}
                {weekTarget > 0 && weekCount >= weekTarget ? ' ✓' : ''}
                {habit.weekdays ? ` · ${formatWeekdays(habit.weekdays)}` : ''}
              </Text>
            )}
            {shows('streak') && streakText !== '' && (
              <Text style={[styles.detail, styles.streak, { color: theme.text }]}>
                {streakText}
              </Text>
            )}
            {shows('today') && dayText && (
              <Text style={[styles.detail, { color: theme.muted }]}>
                {t('card.dayLine', {
                  day: isPast ? formatShort(selectedDay) : t('today.dayToday'),
                  text: dayText,
                })}
              </Text>
            )}
            {shows('today') && goal && goal !== dayText && (
              <Text style={[styles.detail, { color: theme.muted }]}>
                {t('card.dailyGoal', { goal })}
              </Text>
            )}
            {shows('today') && note && (
              <Text style={[styles.detail, { color: theme.muted }]} numberOfLines={1}>
                📝 {note}
              </Text>
            )}
          </View>
        </Pressable>
        {quickStep !== null && (
          <Pressable
            onPress={() => onAdd(quickStep)}
            hitSlop={{ top: 8, bottom: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('card.addLabel', {
              name: habitName(habit),
              amount: `${formatAmount(quickStep)} ${unitLabel(habit.unit, quickStep)}`,
            })}
            accessibilityValue={{ text: goal ?? summary ?? undefined }}
            style={({ pressed }) => [
              styles.add,
              { backgroundColor: mark },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="add" size={22} color={onMarkColor} />
          </Pressable>
        )}
        <CheckButton
          done={done}
          day={selectedDay}
          label={
            isPast
              ? t('card.doneOnDay', { name: habitName(habit), day: formatLong(selectedDay) })
              : t('card.doneToday', { name: habitName(habit) })
          }
          colors={check}
          color={mark}
          onPress={onMark}
        />
      </View>

      {shows('days') && (
        <Pressable
          onPress={onHistory}
          accessibilityRole="button"
          accessibilityLabel={tp(
            isThisWeek ? 'card.weekHistoryLabel' : 'card.otherWeekHistoryLabel',
            weekCount,
            { name: habitName(habit) },
          )}
          style={({ pressed }) => [styles.week, pressed && styles.pressed]}
        >
          {weekDays(selectedDay).map((day) => {
            const selected = day === selectedDay;
            return (
              <View key={day} style={styles.day}>
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[
                    styles.dayName,
                    { color: selected ? theme.text : theme.muted },
                    selected && styles.bold,
                  ]}
                >
                  {dayShort(day)}
                </Text>
                <View style={[styles.ring, selected && { borderColor: theme.text }]}>
                  <DayCircle
                    habit={habit}
                    day={day}
                    size={32}
                    colors={colors}
                    enabled={day <= today}
                  />
                </View>
                {!habit.skipAmount && (
                  <Text
                    maxFontSizeMultiplier={1.2}
                    numberOfLines={1}
                    style={[styles.dayAmount, { color: theme.muted }]}
                  >
                    {getAmount(habit, day) ? formatAmount(getAmount(habit, day)) : ' '}
                  </Text>
                )}
              </View>
            );
          })}
        </Pressable>
      )}
    </Pressable>
  );
}

const CARD_RADIUS = 20;

const styles = StyleSheet.create({
  card: { borderRadius: CARD_RADIUS, padding: 16, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.6 },
  add: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  week: { flexDirection: 'row', marginHorizontal: -8 },
  day: { flex: 1, alignItems: 'center', gap: 3 },
  dayName: { fontSize: 12 },
  bold: { fontWeight: '700' },
  // Seçim halkası dairenin dışında durur; dolu günde de seçildiği anlaşılır.
  ring: { padding: 1, borderWidth: 2, borderRadius: 19, borderColor: 'transparent' },
  dayAmount: { fontSize: 11 },
});

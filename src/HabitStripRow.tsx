import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate, isDone } from './dates';
import { getCardColors } from './habitColors';
import type { Palette } from './palettes';
import { firstDay, getPercent, lastDay, type HabitStats } from './stats';
import type { Habit } from './storage';
import type { Theme } from './theme';

type Props = {
  habit: Habit;
  stats: HabitStats;
  /** Ayın bütün günleri, sırayla */
  days: string[];
  today: string;
  theme: Theme;
  palette: Palette;
  onPress: () => void;
  onHide: () => void;
};

/** Alışkanlığın ayı tek satırda: adı, günleri ve yüzdesi */
export function HabitStripRow({
  habit,
  stats,
  days,
  today,
  theme: appTheme,
  palette,
  onPress,
  onHide,
}: Props) {
  const { theme, mark, track } = getCardColors(habit.color, palette, appTheme);
  const percent = getPercent(stats);
  const first = firstDay(habit);
  const last = lastDay(habit, today);

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${habit.name}, ${stats.count} gün yapıldı, yüzde ${percent}. Grafikleri aç`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Text style={styles.emoji}>{habit.emoji}</Text>
        <View style={styles.middle}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {habit.name}
          </Text>
          <View style={styles.strip}>
            {days.map((day) => {
              const tracked = first <= day && day <= last;
              const color = isDone(habit.done, day) ? mark : track;
              return (
                <View
                  key={day}
                  style={[
                    styles.square,
                    // Gelecek ve takip dışı günler yalnızca çerçevedir.
                    tracked ? { backgroundColor: color } : { borderWidth: 1, borderColor: track },
                  ]}
                />
              );
            })}
          </View>
        </View>
        <Text style={[styles.percent, { color: theme.text }]}>%{percent}</Text>
      </Pressable>

      {habit.deletedOn && (
        <View style={[styles.deleted, { borderTopColor: theme.subtle }]}>
          <Text style={[styles.note, { color: theme.muted }]}>
            {formatDate(habit.deletedOn)} tarihinde silindi
          </Text>
          <Pressable
            onPress={onHide}
            accessibilityRole="button"
            accessibilityLabel={`${habit.name} alışkanlığını özetlerde gizle`}
            style={({ pressed }) => [styles.hide, pressed && styles.pressed]}
          >
            <Text style={[styles.hideText, { color: theme.text }]}>Gizle</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, minHeight: 44 },
  pressed: { opacity: 0.6 },
  emoji: { fontSize: 22 },
  middle: { flex: 1, gap: 6 },
  name: { fontSize: 15, fontWeight: '600' },
  strip: { flexDirection: 'row', gap: 1.5 },
  square: { flex: 1, height: 10, borderRadius: 2 },
  // Şeritler satırlar arasında hizalı kalsın.
  percent: { minWidth: 48, textAlign: 'right', fontSize: 16, fontWeight: '800' },
  deleted: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1 },
  note: { flex: 1, fontSize: 13 },
  hide: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  hideText: { fontSize: 14, fontWeight: '700' },
});

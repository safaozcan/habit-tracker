import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate } from './dates';
import { getCardColors } from './habitColors';
import { useT } from './i18n';
import { OneLine } from './OneLine';
import type { Palette } from './palettes';
import { getPercent, type HabitStats } from './stats';
import type { Habit } from './storage';
import type { Theme } from './theme';
import { habitName } from './habitName';

type Props = {
  habit: Habit;
  stats: HabitStats;
  theme: Theme;
  palette: Palette;
  onPress: () => void;
  onHide: () => void;
  /** Adın altındaki küçük görsel: ayın günleri ya da yılın ayları */
  children: ReactNode;
};

/** Alışkanlığın dönemi tek satırda: adı, küçük görseli ve yüzdesi */
export function HabitStripRow({
  habit,
  stats,
  theme: appTheme,
  palette,
  onPress,
  onHide,
  children,
}: Props) {
  const { t, tp } = useT();
  const { theme } = getCardColors(habit.color, palette);
  const percent = getPercent(stats);

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={
          percent > 0
            ? tp('strip.rowLabel', stats.count, { name: habitName(habit), percent })
            : t('strip.openLabel', { name: habitName(habit) })
        }
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Text style={styles.emoji}>{habit.emoji}</Text>
        <View style={styles.middle}>
          <OneLine style={[styles.name, { color: theme.text }]} minimumFontScale={0.75}>
            {habitName(habit)}
          </OneLine>
          {children}
        </View>
        <Text style={[styles.percent, { color: theme.text }]}>
          {percent > 0 ? t('common.percent', { value: percent }) : ''}
        </Text>
      </Pressable>

      {habit.deletedOn && (
        <View style={[styles.deleted, { borderTopColor: theme.subtle }]}>
          <OneLine style={[styles.note, { color: theme.muted }]}>
            {t('strip.deletedOn', { date: formatDate(habit.deletedOn) })}
          </OneLine>
          <Pressable
            onPress={onHide}
            accessibilityRole="button"
            accessibilityLabel={t('strip.hideLabel', { name: habitName(habit) })}
            style={({ pressed }) => [styles.hide, pressed && styles.pressed]}
          >
            <Text style={[styles.hideText, { color: theme.text }]}>{t('strip.hide')}</Text>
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
  // Şeritler satırlar arasında hizalı kalsın.
  percent: { minWidth: 48, textAlign: 'right', fontSize: 16, fontWeight: '800' },
  deleted: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1 },
  note: { flex: 1, fontSize: 13, paddingVertical: 8 },
  hide: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  hideText: { fontSize: 14, fontWeight: '700' },
});

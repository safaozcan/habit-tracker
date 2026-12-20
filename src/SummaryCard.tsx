import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import { formatDate, MONTHS } from './dates';
import { getCardColors } from './habitColors';
import type { Palette } from './palettes';
import { getHabitStats, getOverGoal, getPercent, monthRange, type HabitStats } from './stats';
import type { Habit } from './storage';
import type { Theme } from './theme';

const BAR_AREA = 56;

type Props = {
  habit: Habit;
  stats: HabitStats;
  today: string;
  theme: Theme;
  palette: Palette;
  /** Verilirse aylara göre dağılım da gösterilir. */
  year?: number;
  onSelectMonth: (month: number) => void;
  onHistory: () => void;
  onHide: () => void;
};

export function SummaryCard({
  habit,
  stats,
  today,
  theme: appTheme,
  palette,
  year,
  onSelectMonth,
  onHistory,
  onHide,
}: Props) {
  const { theme, mark, tint, track } = getCardColors(habit.color, palette, appTheme);
  const percent = getPercent(stats);
  const overGoal = getOverGoal(stats.count, stats.planned);
  // Birim zaten "kez" ise ve sayılar aynıysa toplam satırı tekrar olur.
  const showTotal =
    !habit.skipAmount && stats.total > 0 && !(habit.unit === 'kez' && stats.total === stats.count);

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <Pressable
        onPress={onHistory}
        accessibilityRole="button"
        accessibilityLabel={`${habit.name}, yüzde ${percent}. Grafikleri aç`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={[styles.emojiBox, { backgroundColor: tint }]}>
          <Text style={styles.emoji}>{habit.emoji}</Text>
        </View>
        <View style={styles.texts}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
            {habit.name}
          </Text>
          <Text style={[styles.detail, { color: theme.muted }]}>
            Haftada {habit.weeklyTarget} gün hedefi
          </Text>
        </View>
        <Text style={[styles.percent, { color: theme.text }]}>%{percent}</Text>
        <Ionicons name="chevron-forward" size={18} color={theme.muted} />
      </Pressable>

      <View style={[styles.track, { backgroundColor: track }]}>
        <View style={[styles.fill, { backgroundColor: mark, width: `${percent}%` }]} />
      </View>

      <View style={styles.facts}>
        <Text style={[styles.fact, { color: theme.text }]}>
          {stats.count} {habit.skipAmount ? 'gün tamamlandı' : 'kez yapıldı'}
          <Text style={{ color: theme.muted }}> / hedef {stats.planned}</Text>
        </Text>
        {overGoal && <Text style={[styles.fact, { color: theme.text }]}>🎯 {overGoal}</Text>}
        {showTotal && (
          <Text style={[styles.detail, { color: theme.muted }]}>
            Toplam {formatAmount(stats.total)} {habit.unit}
          </Text>
        )}
      </View>

      {year !== undefined && (
        <View style={styles.months}>
          {MONTHS.map((name, month) => {
            const monthStats = getHabitStats(habit, ...monthRange(year, month), today);
            const count = monthStats?.count ?? 0;
            return (
              <Pressable
                key={name}
                disabled={!monthStats}
                onPress={() => onSelectMonth(month)}
                accessibilityRole="button"
                accessibilityLabel={
                  monthStats
                    ? `${name}: ${count} kez, hedef ${monthStats.planned}. Ayı aç`
                    : `${name}: kayıt yok`
                }
                style={({ pressed }) => [styles.month, pressed && styles.pressed]}
              >
                <View style={styles.barArea}>
                  {monthStats && (
                    <Text maxFontSizeMultiplier={1.1} style={[styles.small, { color: theme.text }]}>
                      {count}
                    </Text>
                  )}
                  {count > 0 && (
                    <View
                      style={[
                        styles.bar,
                        // Ölçek bütün alışkanlıklarda aynı: tam yükseklik 31 gün.
                        { backgroundColor: mark, height: (count / 31) * BAR_AREA },
                      ]}
                    />
                  )}
                </View>
                <View style={[styles.baseline, { backgroundColor: theme.subtle }]} />
                <Text maxFontSizeMultiplier={1.1} style={[styles.small, { color: theme.muted }]}>
                  {name.slice(0, 3)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {habit.deletedOn && (
        <View style={[styles.deleted, { borderTopColor: theme.subtle }]}>
          <Text style={[styles.detail, styles.deletedText, { color: theme.muted }]}>
            {formatDate(habit.deletedOn)} tarihinde silindi
          </Text>
          <Pressable
            onPress={onHide}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`${habit.name} alışkanlığını özetlerde gizle`}
          >
            <Text style={[styles.hide, { color: theme.text }]}>Gizle</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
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
  percent: { fontSize: 24, fontWeight: '800' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  facts: { gap: 2 },
  fact: { fontSize: 15, fontWeight: '600' },
  months: { flexDirection: 'row', marginTop: 4 },
  month: { flex: 1, alignItems: 'center' },
  pressed: { opacity: 0.6 },
  barArea: { height: BAR_AREA + 16, justifyContent: 'flex-end', alignItems: 'center', gap: 2 },
  bar: { width: 14, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  baseline: { height: 1, alignSelf: 'stretch', marginBottom: 4 },
  small: { fontSize: 10 },
  deleted: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  deletedText: { flex: 1 },
  hide: { fontSize: 14, fontWeight: '700' },
});

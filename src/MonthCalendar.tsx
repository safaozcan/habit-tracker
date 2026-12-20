import { Pressable, StyleSheet, Text, View } from 'react-native';

import { addDays, dayNumber, weekStart } from './dates';
import { getHeatColors } from './habitColors';
import { describeDay, getLevel, type DayRate } from './monthSummary';
import type { Theme } from './theme';

const WEEK = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];

type Props = {
  /** Ayın bütün günleri, sırayla */
  rates: DayRate[];
  today: string;
  theme: Theme;
  onSelect: (day: string) => void;
};

/** Ayın her gününü, o gün yapılanların oranına göre renklendiren takvim */
export function MonthCalendar({ rates, today, theme, onSelect }: Props) {
  const heat = getHeatColors(theme);
  const perfect = rates.filter((rate) => getLevel(rate) === 4).length;

  // Takvim Pazartesi ile başlar; ayın dışında kalan hücreler boştur.
  const monday = weekStart(rates[0].day);
  const byDay = new Map(rates.map((rate) => [rate.day, rate]));
  const last = rates[rates.length - 1].day;
  const weeks: string[][] = [];
  for (let start = monday; start <= last; start = addDays(start, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(start, i)));
  }

  const renderDay = (day: string) => {
    const rate = byDay.get(day);
    if (!rate) return <View key={day} style={styles.cell} />;
    const level = getLevel(rate);
    const colors = level === null ? null : heat[level];
    return (
      <Pressable
        key={day}
        onPress={() => onSelect(day)}
        disabled={!colors}
        accessibilityRole="button"
        accessibilityState={{ disabled: !colors }}
        accessibilityLabel={describeDay(rate, today)}
        style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
      >
        <View
          style={[
            styles.day,
            colors && { backgroundColor: colors.color },
            day === today && { borderColor: theme.text },
          ]}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.dayText, { color: colors?.onColor ?? theme.muted }]}
          >
            {dayNumber(day)}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.week} accessible={false} importantForAccessibility="no-hide-descendants">
        {WEEK.map((name, i) => (
          <Text
            key={i}
            maxFontSizeMultiplier={1.3}
            style={[styles.weekday, { color: theme.muted }]}
          >
            {name}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} style={styles.week}>
          {week.map(renderDay)}
        </View>
      ))}

      <View style={styles.footer}>
        <Text style={[styles.perfect, { color: theme.text }]}>
          {perfect > 0 ? `${perfect} gün hepsini yaptın` : 'Hepsini yaptığın gün yok'}
        </Text>
        <View
          style={styles.legend}
          accessible
          accessibilityLabel="Renkler: açıktan belirgine, az yapılandan hepsi yapılana"
        >
          <Text style={[styles.legendText, { color: theme.muted }]}>az</Text>
          {heat.map(({ color }) => (
            <View key={color} style={[styles.box, { backgroundColor: color }]} />
          ))}
          <Text style={[styles.legendText, { color: theme.muted }]}>tam</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Yan boşluk dar: 360 pt genişlikteki ekranda da günler 44 pt kalsın.
  card: { borderRadius: 20, paddingHorizontal: 5, paddingVertical: 12 },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', paddingBottom: 4 },
  cell: { flex: 1, height: 46, padding: 2 },
  pressed: { opacity: 0.6 },
  day: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 14, fontWeight: '600' },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 11,
    paddingTop: 12,
  },
  perfect: { fontSize: 15, fontWeight: '600' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { fontSize: 13, marginHorizontal: 2 },
  box: { width: 14, height: 14, borderRadius: 4 },
});

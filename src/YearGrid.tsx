import { memo } from 'react';
import { PixelRatio, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { addDays, monthName, monthNames, weekStart } from './dates';
import { getHeatColors } from './habitColors';
import { HeatLegend } from './HeatLegend';
import { useT } from './i18n';
import { describeMonth, getLevel, type DayRate, type MonthSummary } from './periodSummary';
import type { Theme } from './theme';

const CARD_PADDING = 8;

type Week = (DayRate | undefined)[];

type Props = {
  /** Yılın bütün günleri, sırayla */
  rates: DayRate[];
  months: MonthSummary[];
  today: string;
  theme: Theme;
  /** Sayfanın, kartın iki yanında bıraktığı toplam boşluk */
  margin: number;
  onSelectMonth: (month: number) => void;
};

/** Haftaları aylara böler. İki aya düşen hafta, Perşembesinin ayına yazılır. */
function groupWeeks(rates: DayRate[]): Week[][] {
  const byDay = new Map(rates.map((rate) => [rate.day, rate]));
  const first = rates[0].day;
  const last = rates[rates.length - 1].day;
  const groups: Week[][] = monthNames().map((): Week[] => []);
  for (let monday = weekStart(first); monday <= last; monday = addDays(monday, 7)) {
    const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    // Yılın başındaki ve sonundaki yarım haftalar Ocak'ta ve Aralık'ta kalır.
    const thursday = days[3] < first ? first : days[3] > last ? last : days[3];
    groups[Number(thursday.slice(5, 7)) - 1].push(days.map((day) => byDay.get(day)));
  }
  return groups;
}

/** Yılın her gününü tek blokta gösteren ızgara: sütunlar hafta, satırlar gün */
export function YearGrid({ rates, months, today, theme, margin, onSelectMonth }: Props) {
  const { t } = useT();
  const { width } = useWindowDimensions();
  const groups = groupWeeks(rates);

  // Yatay kaydırma olmadan sığan en geniş sütun; aralıklar eşit görünsün diye fiziksel
  // piksele yuvarlanır.
  const columns = groups.reduce((sum, weeks) => sum + weeks.length, 0);
  const pixel = PixelRatio.get();
  const pitch = Math.floor(((width - margin - CARD_PADDING * 2) / columns) * pixel) / pixel;
  // Çok dar ekranda dört haftaya üç harf sığmaz.
  const labelLength = pitch < 5.5 ? 1 : 3;

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View style={styles.grid}>
        {groups.map((weeks, month) => {
          const enabled = months[month].percent !== null;
          return (
            <Pressable
              key={month}
              onPress={() => onSelectMonth(month)}
              disabled={!enabled}
              accessibilityRole="button"
              accessibilityState={{ disabled: !enabled }}
              accessibilityLabel={describeMonth(months[month])}
              style={({ pressed }) => [styles.month, pressed && styles.pressed]}
            >
              <Text
                maxFontSizeMultiplier={1.1}
                numberOfLines={1}
                style={[styles.label, { color: theme.muted, width: weeks.length * pitch }]}
              >
                {monthName(month).slice(0, labelLength)}
              </Text>
              <Cells weeks={weeks} pitch={pitch} today={today} theme={theme} />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.footer}>
        <Text style={[styles.hint, { color: theme.muted }]}>{t('yearGrid.hint')}</Text>
        <HeatLegend theme={theme} />
      </View>
    </View>
  );
}

type CellsProps = { weeks: Week[]; pitch: number; today: string; theme: Theme };

const Cells = memo(function Cells({ weeks, pitch, today, theme }: CellsProps) {
  const heat = getHeatColors(theme);
  const gap = pitch >= 8 ? 2 : 1;
  const size = pitch - gap;
  return (
    <View style={styles.weeks}>
      {weeks.map((week, column) => (
        <View key={column} style={{ width: pitch, gap }}>
          {week.map((rate, row) => {
            const level = rate ? getLevel(rate) : null;
            return (
              <View
                key={row}
                style={[
                  { width: size, height: size, borderRadius: size / 4 },
                  level !== null && { backgroundColor: heat[level].color },
                  rate?.day === today && { borderWidth: 1, borderColor: theme.text },
                ]}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: 20, paddingHorizontal: CARD_PADDING, paddingVertical: 12, gap: 12 },
  grid: { flexDirection: 'row', justifyContent: 'center' },
  month: { paddingVertical: 4, gap: 4 },
  pressed: { opacity: 0.5 },
  label: { fontSize: 10, fontWeight: '600' },
  weeks: { flexDirection: 'row' },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 8,
  },
  hint: { fontSize: 13 },
});

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { monthName } from './dates';
import { getHeatColors } from './habitColors';
import { useT } from './i18n';
import { getBestAndHardestMonth, type MonthSummary } from './periodSummary';
import type { Theme } from './theme';

const BAR_AREA = 96;

type Props = {
  months: MonthSummary[];
  theme: Theme;
  onSelectMonth: (month: number) => void;
};

/** Ayların genel yüzdesi. Ölçek hep 0-100'dür; bir çubuğa dokununca o ay açılır. */
export function YearTrend({ months, theme, onSelectMonth }: Props) {
  const { t } = useT();
  const heat = getHeatColors(theme);
  const extremes = getBestAndHardestMonth(months);

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {t('trend.title')}
      </Text>
      <View style={styles.columns}>
        {months.map(({ month, percent, isFuture }) => {
          const isBest = month === extremes?.best.month;
          return (
            <Pressable
              key={month}
              onPress={() => onSelectMonth(month)}
              disabled={percent === null}
              accessible={percent !== null}
              accessibilityRole="button"
              accessibilityLabel={
                percent === null ? undefined : t('trend.barLabel', { month: monthName(month), percent })
              }
              style={({ pressed }) => [styles.column, pressed && styles.pressed]}
            >
              <View style={styles.barArea}>
                {percent !== null && (
                  <>
                    <Text
                      maxFontSizeMultiplier={1.1}
                      numberOfLines={1}
                      style={[styles.small, { color: theme.text }]}
                    >
                      {percent}
                    </Text>
                    <View
                      style={[
                        styles.bar,
                        {
                          height: Math.max(3, (percent / 100) * BAR_AREA),
                          backgroundColor: heat[isBest ? 4 : 2].color,
                        },
                      ]}
                    />
                  </>
                )}
              </View>
              <View style={[styles.base, { backgroundColor: theme.subtle }]} />
              <Text
                maxFontSizeMultiplier={1.1}
                numberOfLines={1}
                style={[
                  styles.small,
                  { color: isBest ? theme.text : theme.muted },
                  isBest && styles.bold,
                  isFuture && styles.future,
                ]}
              >
                {monthName(month).slice(0, 3)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {extremes && (
        <Text style={[styles.sentence, { color: theme.text }]}>
          {t('trend.extremes', {
            best: monthName(extremes.best.month),
            bestPercent: extremes.best.percent,
            hardest: monthName(extremes.hardest.month),
            hardestPercent: extremes.hardest.percent,
          })}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 14, gap: 10 },
  title: { fontSize: 16, fontWeight: '700', paddingHorizontal: 8 },
  columns: { flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center' },
  pressed: { opacity: 0.5 },
  barArea: { height: BAR_AREA + 18, justifyContent: 'flex-end', alignItems: 'center', gap: 2 },
  bar: { width: 16, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  base: { height: 1, alignSelf: 'stretch', marginBottom: 4 },
  small: { fontSize: 10, lineHeight: 14 },
  bold: { fontWeight: '800' },
  future: { opacity: 0.45 },
  sentence: { fontSize: 15, lineHeight: 21, paddingHorizontal: 8 },
});

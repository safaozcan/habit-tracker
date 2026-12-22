import type { ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatAmount } from './amount';
import { weekdayLabels } from './dates';
import { getHeatColors } from './habitColors';
import { useT } from './i18n';
import type { Insights, YearInsights } from './periodSummary';
import type { Theme } from './theme';
import { unitLabel } from './units';

const BAR_AREA = 48;

type Props = {
  /** Yıllık özetin ek kartları yalnızca verilirse çizilir. */
  insights: Insights & Partial<YearInsights>;
  period: 'month' | 'year';
  theme: Theme;
};

/** Dönemin öne çıkanları; yalnızca anlamlı olan kartlar çizilir. */
export function InsightCards({ insights, period, theme }: Props) {
  const { t, tp } = useT();
  const { fontScale } = useWindowDimensions();
  const { best, hardest, streak, totals, weekday, steadiest, changes } = insights;
  const changeText = [
    changes?.added ? t('insight.changesAdded', { count: changes.added }) : '',
    changes?.dropped ? t('insight.changesDropped', { count: changes.dropped }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const isEmpty = !best && !hardest && !streak && totals.length === 0 && !weekday;
  if (isEmpty && !steadiest && !changeText) return null;

  // Büyük yazıda iki sütun dar kalır.
  const wide = fontScale > 1.3;
  const card = (title: string, value: string, note?: string, children?: ReactNode) => (
    <View
      key={title}
      accessible
      accessibilityLabel={[title, value, note].filter(Boolean).join(', ')}
      style={[styles.card, { backgroundColor: theme.card }, (wide || children !== undefined) && styles.full]}
    >
      <Text style={[styles.title, { color: theme.muted }]}>{title}</Text>
      <Text style={[styles.value, { color: theme.text }]} numberOfLines={children ? undefined : 3}>
        {value}
      </Text>
      {note && <Text style={[styles.note, { color: theme.muted }]}>{note}</Text>}
      {children}
    </View>
  );

  const heat = getHeatColors(theme);
  const initials = weekdayLabels('narrow');
  return (
    <View style={styles.grid}>
      {best && card(t('insight.best'), best.name, t('common.percent', { value: best.percent }))}
      {hardest &&
        card(
          t('insight.hardest'),
          hardest.name,
          tp('insight.hardestNote', hardest.planned, { done: hardest.count }),
        )}
      {streak &&
        card(
          t(period === 'month' ? 'insight.streakMonth' : 'insight.streakYear'),
          tp('common.days', streak.days),
          streak.name,
        )}
      {totals.length > 0 &&
        card(
          t('insight.totals'),
          // Sayı ile birimi ayrı satırlara düşmesin.
          totals.map(({ unit, total }) => `${formatAmount(total)}\u00a0${unitLabel(unit, total)}`).join(' · '),
        )}
      {steadiest &&
        card(
          t('insight.steadiest'),
          steadiest.name,
          steadiest.lowest === 100
            ? t('insight.steadyAll')
            : t('insight.steadyMin', { percent: steadiest.lowest }),
        )}
      {changeText !== '' && card(t('insight.changesTitle'), changeText)}
      {weekday &&
        card(
          t('insight.weekdayTitle'),
          t('insight.weekdayBest', { day: weekday.name }),
          undefined,
          <View style={styles.bars}>
            {weekday.rates.map((rate, i) => (
              <View key={i} style={styles.column}>
                <View style={styles.barArea}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: Math.max(3, rate * BAR_AREA),
                        backgroundColor: heat[i === weekday.index ? 4 : 1].color,
                      },
                    ]}
                  />
                </View>
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[
                    styles.axis,
                    { color: theme.muted },
                    i === weekday.index && { color: theme.text, fontWeight: '800' },
                  ]}
                >
                  {initials[i]}
                </Text>
              </View>
            ))}
          </View>,
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  // Tek kalan kart satırı doldurur.
  card: { flexGrow: 1, flexBasis: '45%', borderRadius: 16, padding: 14, gap: 4 },
  full: { flexBasis: '100%' },
  title: { fontSize: 13, fontWeight: '600' },
  value: { fontSize: 17, fontWeight: '700' },
  note: { fontSize: 14 },
  bars: { flexDirection: 'row', marginTop: 8 },
  column: { flex: 1, alignItems: 'center', gap: 4 },
  barArea: { height: BAR_AREA, justifyContent: 'flex-end' },
  bar: { width: 20, borderRadius: 4 },
  axis: { fontSize: 12, fontWeight: '600' },
});

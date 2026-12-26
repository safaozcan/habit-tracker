import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatTick, getTicks, thinLabels, type Bar, type Target } from './charts';
import { useT } from './i18n';
import { OneLine } from './OneLine';
import type { Theme } from './theme';

const PLOT_HEIGHT = 120;
const AXIS_WIDTH = 44;
/** Sayfanın yan boşluğu ve kartın iç boşluğu */
const SIDE = 20;
const PADDING = 16;

type Props = {
  title: string;
  /** Çubuk seçili değilken başlığın altında yazar. */
  summary: string;
  bars: Bar[];
  /** Çubuğun değerini birimiyle yazar: 3 → "3 bardak" */
  format: (value: number) => string;
  color: string;
  theme: Theme;
  /** Kesikli çizgiyle gösterilen hedef; arada değiştiyse çizgi de o çubukta yer değiştirir. */
  target?: Target;
  /** Başlığın altındaki seçenekler, örn. hareketler */
  children?: ReactNode;
};

/** Sütun grafik. Bir sütuna dokununca değeri başlığın altında yazar. */
export function BarChart({ title, summary, bars, format, color, theme, target, children }: Props) {
  const { t } = useT();
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(...bars.map(({ value }) => value), ...(target?.values ?? []).map((value) => value ?? 0));
  const ticks = getTicks(max || 1);
  const top = ticks[ticks.length - 1];
  const { width, fontScale } = useWindowDimensions();
  const plotWidth = width - 2 * (SIDE + PADDING) - AXIS_WIDTH;
  const labels = thinLabels(bars.map(({ axis }) => axis), plotWidth / bars.length, fontScale);
  const describe = ({ name, value }: Bar) => t('chart.barValue', { name, value: format(value) });

  // Sütunlar dar olduğundan boş bir yere dokunmak en yakındaki dolu sütunu seçer.
  const select = (index: number) => {
    const nearest = bars.reduce<number | null>((best, { value }, i) => {
      if (value === 0) return best;
      return best === null || Math.abs(i - index) < Math.abs(best - index) ? i : best;
    }, null);
    setSelected(nearest === selected ? null : nearest);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <OneLine style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </OneLine>
      {children}
      <OneLine style={[styles.summary, { color: theme.muted }]} accessibilityLiveRegion="polite">
        {selected === null ? summary : describe(bars[selected])}
      </OneLine>

      <View style={styles.chart}>
        <View style={styles.ticks}>
          {ticks.map((tick) => (
            <Text
              key={tick}
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              style={[
                styles.small,
                styles.tick,
                { color: theme.muted, bottom: (tick / top) * PLOT_HEIGHT - 7 },
              ]}
            >
              {formatTick(tick)}
            </Text>
          ))}
        </View>
        <View style={styles.plot}>
          {ticks.map((tick) => (
            <View
              key={tick}
              style={[
                styles.grid,
                { backgroundColor: theme.subtle, bottom: (tick / top) * PLOT_HEIGHT },
              ]}
            />
          ))}
          <View style={styles.columns}>
            {bars.map((bar, i) => (
              <Pressable
                key={bar.name}
                onPress={() => select(i)}
                accessible={bar.value > 0}
                accessibilityRole="button"
                accessibilityLabel={describe(bar)}
                accessibilityState={{ selected: i === selected }}
                style={styles.column}
              >
                {bar.value > 0 && (
                  <View
                    style={[
                      styles.bar,
                      {
                        backgroundColor: color,
                        height: Math.max(3, (bar.value / top) * PLOT_HEIGHT),
                      },
                      selected !== null && selected !== i && styles.faded,
                    ]}
                  />
                )}
              </Pressable>
            ))}
          </View>
          {target && (
            <View pointerEvents="none" style={styles.targets}>
              {target.values.map((value, i) => (
                <View key={bars[i].name} style={styles.targetSlot}>
                  {value !== null && (
                    <View style={[styles.target, { bottom: (value / top) * PLOT_HEIGHT }]}>
                      {Array.from({ length: Math.ceil(80 / bars.length) }, (_, dash) => (
                        <View key={dash} style={[styles.dash, { backgroundColor: theme.muted }]} />
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
      <View style={styles.axis}>
        {bars.map((bar, i) => (
          <View key={bar.name} style={styles.axisSlot}>
            {labels[i] !== '' && (
              <View style={styles.axisLabel}>
                <Text
                  maxFontSizeMultiplier={1.1}
                  numberOfLines={1}
                  style={[styles.small, styles.axisText, { color: theme.muted }]}
                >
                  {labels[i]}
                </Text>
              </View>
            )}
          </View>
        ))}
      </View>
      {target && (
        <View style={styles.legend}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dash, { backgroundColor: theme.muted }]} />
          ))}
          <OneLine style={[styles.legendText, { color: theme.muted }]}>{target.label}</OneLine>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: PADDING, gap: 8 },
  title: { fontSize: 16, fontWeight: '700' },
  summary: { fontSize: 14 },
  small: { fontSize: 11, lineHeight: 14 },
  chart: { flexDirection: 'row', marginTop: 8 },
  ticks: { width: AXIS_WIDTH, height: PLOT_HEIGHT },
  // "51,5 bin" gibi uzun sayılar kartın iç boşluğuna taşar, kesilmez.
  tick: { position: 'absolute', left: -10, right: 8, textAlign: 'right' },
  plot: { flex: 1, height: PLOT_HEIGHT },
  grid: { position: 'absolute', left: 0, right: 0, height: 1 },
  columns: { flex: 1, flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '70%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  faded: { opacity: 0.4 },
  targets: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  targetSlot: { flex: 1 },
  target: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 4,
    overflow: 'hidden',
  },
  dash: { width: 6, height: 1.5, flexShrink: 0 },
  axis: { flexDirection: 'row', marginLeft: AXIS_WIDTH },
  axisSlot: { flex: 1, height: 18, alignItems: 'center' },
  // Ay görünümünde yazı, dar sütununun dışına taşabilir.
  axisLabel: { width: 44, flexShrink: 0 },
  axisText: { textAlign: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { fontSize: 13, marginLeft: 4 },
});

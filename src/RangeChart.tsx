import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { thinLabels } from './charts';
import { OneLine } from './OneLine';
import type { Theme } from './theme';

const PLOT_HEIGHT = 150;
const AXIS_WIDTH = 44;
/** Sayfanın yan boşluğu ve kartın iç boşluğu */
const SIDE = 20;
const PADDING = 16;

/** Bir çubuk: başladığı ve bittiği değer. Değeri yoksa yeri boş kalır. */
export type RangeBar = {
  axis: string;
  name: string;
  range: { start: number; end: number } | null;
  /** Seçilince yazan metin */
  text: string;
};

type Props = {
  title: string;
  /** Çubuk seçili değilken yazar. */
  summary: string;
  bars: RangeBar[];
  /** Küçükten büyüğe; küçük değer yukarıdadır. */
  ticks: number[];
  tickLabel: (value: number) => string;
  color: string;
  theme: Theme;
};

/** Başı ve sonu olan yüzen çubuklar, örn. gecelerin yatış ve kalkış saati */
export function RangeChart({ title, summary, bars, ticks, tickLabel, color, theme }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const { width, fontScale } = useWindowDimensions();
  const plotWidth = width - 2 * (SIDE + PADDING) - AXIS_WIDTH;
  const labels = thinLabels(bars.map(({ axis }) => axis), plotWidth / bars.length, fontScale);
  const [first, last] = [ticks[0], ticks[ticks.length - 1]];
  const toY = (value: number) => ((value - first) / (last - first)) * PLOT_HEIGHT;

  // Çubuklar dar olduğundan boş bir yere dokunmak en yakındaki doluyu seçer.
  const select = (index: number) => {
    const nearest = bars.reduce<number | null>((best, { range }, i) => {
      if (!range) return best;
      return best === null || Math.abs(i - index) < Math.abs(best - index) ? i : best;
    }, null);
    setSelected(nearest === selected ? null : nearest);
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <OneLine style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </OneLine>
      <OneLine style={[styles.summary, { color: theme.muted }]} accessibilityLiveRegion="polite">
        {selected === null ? summary : bars[selected].text}
      </OneLine>
      <View style={styles.chart}>
        <View style={styles.ticks}>
          {ticks.map((tick) => (
            <Text
              key={tick}
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              style={[styles.small, styles.tick, { color: theme.muted, top: toY(tick) - 7 }]}
            >
              {tickLabel(tick)}
            </Text>
          ))}
        </View>
        <View style={styles.plot}>
          {ticks.map((tick) => (
            <View
              key={tick}
              style={[styles.grid, { backgroundColor: theme.subtle, top: toY(tick) }]}
            />
          ))}
          {bars.map(({ name, range, text }, i) => (
            <Pressable
              key={name}
              onPress={() => select(i)}
              accessible={range !== null}
              accessibilityRole="button"
              accessibilityLabel={text}
              accessibilityState={{ selected: i === selected }}
              style={styles.column}
            >
              {range && (
                <View
                  style={[
                    styles.bar,
                    {
                      backgroundColor: color,
                      top: toY(range.start),
                      height: Math.max(4, toY(range.end) - toY(range.start)),
                    },
                    selected !== null && selected !== i && styles.faded,
                  ]}
                />
              )}
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.axis}>
        {bars.map(({ name }, i) => (
          <View key={name} style={styles.axisSlot}>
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
  tick: { position: 'absolute', left: -10, right: 8, textAlign: 'right' },
  plot: { flex: 1, height: PLOT_HEIGHT, flexDirection: 'row' },
  grid: { position: 'absolute', left: 0, right: 0, height: 1 },
  column: { flex: 1, alignItems: 'center' },
  bar: { position: 'absolute', width: '70%', maxWidth: 24, borderRadius: 4 },
  faded: { opacity: 0.4 },
  axis: { flexDirection: 'row', marginLeft: AXIS_WIDTH, marginTop: 4 },
  axisSlot: { flex: 1, height: 18, alignItems: 'center' },
  // Ay görünümünde yazı, dar sütununun dışına taşabilir.
  axisLabel: { width: 44, flexShrink: 0 },
  axisText: { textAlign: 'center' },
});

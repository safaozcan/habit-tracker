import { useId, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { formatTick, getLabelStep, getRangeTicks } from './charts';
import { smoothPath, type Point } from './curve';
import { useT } from './i18n';
import { OneLine } from './OneLine';
import type { Theme } from './theme';

const HEIGHT = 130;
const AXIS_WIDTH = 44;
/** Uçtaki noktalar kırpılmasın */
const INSET = 8;

export type LinePoint = {
  /** Dönemin neresinde olduğu: 0-1 */
  at: number;
  /** Seçilince yazan tarih */
  name: string;
  value: number;
};

type AreaProps = { points: Point[]; width: number; height: number; color: string };

/** Yumuşak eğri ve altındaki renk geçişi */
function Area({ points, width, height, color }: AreaProps) {
  // SVG kimliğinde iki nokta üst üste kullanılamaz.
  const id = `area${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (points.length < 2) return null;
  const path = smoothPath(points);
  const last = points[points.length - 1];
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.3} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={`${path} L ${last.x} ${height} L ${points[0].x} ${height} Z`} fill={`url(#${id})`} />
      <Path d={path} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    </Svg>
  );
}

type SparklineProps = { values: number[]; color: string };

/** Özet kutusundaki eksensiz küçük çizgi; ikiden az değerde çizilmez. */
export function Sparkline({ values, color }: SparklineProps) {
  const [width, setWidth] = useState(0);
  if (values.length < 2) return null;
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const points = values.map((value, i) => ({
    x: 2 + (i / (values.length - 1)) * (width - 4),
    y: max === min ? 16 : 28 - ((value - min) / (max - min)) * 24,
  }));
  return (
    <View
      style={styles.sparkline}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    >
      {width > 0 && <Area points={points} width={width} height={32} color={color} />}
    </View>
  );
}

type Props = {
  title: string;
  /** Nokta seçili değilken yazar. */
  summary: string;
  points: LinePoint[];
  axis: { at: number; label: string }[];
  format: (value: number) => string;
  /** Verilmezse değerlere göre bulunur; küçükten büyüğe */
  ticks?: number[];
  tickLabel?: (value: number) => string;
  /** Küçük değer yukarıda, örn. tempo */
  inverted?: boolean;
  color: string;
  theme: Theme;
  /** Başlığın altındaki seçenekler */
  children?: ReactNode;
};

/** Çizgi grafik. Bir noktaya dokununca tarihi ve değeri yazar; ekseni sıfırdan başlamayabilir. */
export function LineChart({
  title,
  summary,
  points,
  axis,
  format,
  ticks: givenTicks,
  tickLabel = formatTick,
  inverted = false,
  color,
  theme,
  children,
}: Props) {
  const { t } = useT();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const pressedX = useRef(0);
  const values = points.map(({ value }) => value);
  const ticks = givenTicks ?? getRangeTicks(Math.min(...values), Math.max(...values));
  const [bottom, top] = [ticks[0], ticks[ticks.length - 1]];
  const toX = (at: number) => INSET + at * (width - 2 * INSET);
  const toY = (value: number) => {
    const ratio = (value - bottom) / (top - bottom);
    return (inverted ? ratio : 1 - ratio) * HEIGHT;
  };
  const { fontScale } = useWindowDimensions();
  const labelStep =
    axis.length > 1 ? getLabelStep(toX(axis[1].at) - toX(axis[0].at), fontScale) : 1;
  const labels = axis.filter((_, i) => i % labelStep === 0);
  const places = points.map(({ at, value }) => ({ x: toX(at), y: toY(value) }));
  const text =
    selected === null
      ? summary
      : t('chart.barValue', { name: points[selected].name, value: format(points[selected].value) });

  const select = (x: number) => {
    const nearest = places.reduce(
      (best, place, i) => (Math.abs(place.x - x) < Math.abs(places[best].x - x) ? i : best),
      0,
    );
    setSelected(nearest === selected ? null : nearest);
  };
  const step = (by: 1 | -1) =>
    setSelected(
      selected === null
        ? points.length - 1
        : Math.min(points.length - 1, Math.max(0, selected + by)),
    );

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <OneLine style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </OneLine>
      {children}
      <OneLine style={[styles.summary, { color: theme.muted }]}>{text}</OneLine>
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
        <Pressable
          onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
          // Dokunulan yer yalnızca basma olayında her platformda bulunur.
          onPressIn={({ nativeEvent }) => {
            pressedX.current = nativeEvent.locationX;
          }}
          onPress={() => select(pressedX.current)}
          accessibilityRole="adjustable"
          accessibilityLabel={title}
          accessibilityValue={{ text }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={({ nativeEvent }) =>
            step(nativeEvent.actionName === 'increment' ? 1 : -1)
          }
          style={styles.plot}
        >
          {width > 0 && (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
                {ticks.map((tick) => (
                  <Line
                    key={tick}
                    x1={0}
                    x2={width}
                    y1={toY(tick)}
                    y2={toY(tick)}
                    stroke={theme.subtle}
                    strokeWidth={1}
                  />
                ))}
              </Svg>
              <Area points={places} width={width} height={HEIGHT} color={color} />
              <Svg width={width} height={HEIGHT} style={[StyleSheet.absoluteFill, styles.overflow]}>
                {places.map(({ x, y }, i) => (
                  <Circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={i === selected ? 7 : places.length > 12 ? 3 : 5}
                    fill={color}
                    stroke={theme.card}
                    strokeWidth={2}
                  />
                ))}
              </Svg>
            </View>
          )}
        </Pressable>
      </View>
      <View style={styles.axis}>
        {width > 0 &&
          labels.map(({ at, label }) => (
            <Text
              key={at}
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              style={[styles.small, styles.axisText, { color: theme.muted, left: toX(at) - 22 }]}
            >
              {label}
            </Text>
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 8 },
  title: { fontSize: 16, fontWeight: '700' },
  summary: { fontSize: 14 },
  small: { fontSize: 11, lineHeight: 14 },
  chart: { flexDirection: 'row', marginTop: 12 },
  ticks: { width: AXIS_WIDTH, height: HEIGHT },
  // "51,5 bin" gibi uzun sayılar kartın iç boşluğuna taşar, kesilmez.
  tick: { position: 'absolute', left: -10, right: 8, textAlign: 'right' },
  plot: { flex: 1, height: HEIGHT },
  overflow: { overflow: 'visible' },
  axis: { height: 18, marginLeft: AXIS_WIDTH },
  axisText: { position: 'absolute', width: 44, textAlign: 'center' },
  sparkline: { height: 32, marginTop: 6 },
});

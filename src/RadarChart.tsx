import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

import { useT } from './i18n';
import type { Theme } from './theme';

const WIDTH = 280;
const HEIGHT = 200;
const RADIUS = 74;
const CENTER = { x: WIDTH / 2, y: HEIGHT / 2 };

type Props = {
  /** En az üç eksen */
  axes: { name: string; value: number; previous: number }[];
  color: string;
  theme: Theme;
};

/** Gruplar arasındaki dengeyi gösteren şekil; önceki dönem kesikli çizgiyle üst üstedir. */
export function RadarChart({ axes, color, theme }: Props) {
  const { t } = useT();
  const max = Math.max(...axes.flatMap(({ value, previous }) => [value, previous]));
  const place = (index: number, ratio: number) => {
    const angle = (index / axes.length) * 2 * Math.PI - Math.PI / 2;
    return {
      x: CENTER.x + Math.cos(angle) * RADIUS * ratio,
      y: CENTER.y + Math.sin(angle) * RADIUS * ratio,
    };
  };
  const polygon = (ratio: (axis: Props['axes'][number]) => number) =>
    axes
      .map((axis, i) => place(i, ratio(axis)))
      .map(({ x, y }) => `${x},${y}`)
      .join(' ');
  const compares = axes.some(({ previous }) => previous > 0);

  const legend = (label: string, stroke: string, dashed: boolean) => (
    <View style={styles.legendItem}>
      <Svg width={20} height={4}>
        <Line
          x1={0}
          x2={20}
          y1={2}
          y2={2}
          stroke={stroke}
          strokeWidth={2.5}
          strokeDasharray={dashed ? '5 3' : undefined}
        />
      </Svg>
      <Text style={[styles.legendText, { color: theme.muted }]}>{label}</Text>
    </View>
  );

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={axes.map((axis) => t('workout.muscleValue', axis)).join('; ')}
      style={styles.wrap}
    >
      <View style={styles.plot}>
        <Svg width={WIDTH} height={HEIGHT} style={StyleSheet.absoluteFill}>
          {[1 / 3, 2 / 3, 1].map((ratio) => (
            <Polygon
              key={ratio}
              points={polygon(() => ratio)}
              fill="none"
              stroke={theme.muted}
              strokeOpacity={0.3}
              strokeWidth={1.5}
            />
          ))}
          {axes.map(({ name }, i) => {
            const { x, y } = place(i, 1);
            return (
              <Line
                key={name}
                x1={CENTER.x}
                y1={CENTER.y}
                x2={x}
                y2={y}
                stroke={theme.muted}
              strokeOpacity={0.3}
                strokeWidth={1.5}
              />
            );
          })}
          {compares && (
            <Polygon
              points={polygon(({ previous }) => previous / max)}
              fill="none"
              stroke={theme.muted}
              strokeWidth={2}
              strokeDasharray="5 4"
            />
          )}
          <Polygon
            points={polygon(({ value }) => value / max)}
            fill={color}
            fillOpacity={0.22}
            stroke={color}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {axes.map(({ name, value }, i) => {
            const { x, y } = place(i, value / max);
            return <Circle key={name} cx={x} cy={y} r={3.5} fill={color} />;
          })}
        </Svg>
        {axes.map(({ name }, i) => {
          const { x, y } = place(i, 1.2);
          const side = Math.abs(x - CENTER.x) < 8 ? 'center' : x > CENTER.x ? 'left' : 'right';
          const left = { center: x - 45, left: x, right: x - 90 }[side];
          return (
            <Text
              key={name}
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              style={[
                styles.label,
                { color: theme.text, left, top: y - 8, textAlign: side },
              ]}
            >
              {name}
            </Text>
          );
        })}
      </View>
      {compares && (
        <View style={styles.legend}>
          {legend(t('workout.now'), color, false)}
          {legend(t('workout.before'), theme.muted, true)}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 8 },
  plot: { width: WIDTH, height: HEIGHT },
  label: { position: 'absolute', width: 90, fontSize: 12, lineHeight: 16, fontWeight: '600' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { fontSize: 13 },
});

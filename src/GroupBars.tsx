import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { OneLine } from './OneLine';
import type { Theme } from './theme';

type Props = {
  title: string;
  groups: { name: string; value: number }[];
  /** 24 → "24 set" */
  format: (value: number) => string;
  /** Çubuğun tam dolduğu değer; verilmezse en büyük grup */
  max?: number;
  color: string;
  theme: Theme;
  /** Başlıkla çubukların arasındaki çizim */
  children?: ReactNode;
};

/** Dağılım: her grup için yatay bir çubuk. Grup yoksa çizilmez. */
export function GroupBars({ title, groups, format, max: full, color, theme, children }: Props) {
  if (groups.length === 0) return null;
  const max = full ?? Math.max(...groups.map(({ value }) => value));
  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <OneLine style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        {title}
      </OneLine>
      {children}
      {groups.map(({ name, value }) => (
        <View key={name} accessible style={styles.group}>
          <View style={styles.texts}>
            <OneLine style={[styles.name, { color: theme.text }]}>
              {name}
            </OneLine>
            <Text style={[styles.value, { color: theme.text }]}>{format(value)}</Text>
          </View>
          <View style={[styles.bar, { backgroundColor: color, width: `${(value / max) * 100}%` }]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  group: { gap: 6 },
  texts: { flexDirection: 'row', gap: 12 },
  name: { flex: 1, fontSize: 15 },
  value: { fontSize: 15, fontWeight: '600' },
  bar: { height: 8, minWidth: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
});

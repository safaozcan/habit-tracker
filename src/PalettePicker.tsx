import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PALETTES, type PaletteId } from './palettes';
import type { Theme } from './theme';

type Props = {
  selected: PaletteId;
  theme: Theme;
  onSelect: (id: PaletteId) => void;
};

/** Renk paletlerini örnek renkleriyle gösteren kartlar */
export function PalettePicker({ selected, theme, onSelect }: Props) {
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {PALETTES.map(({ id, name, light, dark, habitColors }) => {
        const active = id === selected;
        const colors = habitColors?.map(({ hex }) => hex) ?? [light.accent, dark.accent];
        return (
          <Pressable
            key={id}
            onPress={() => onSelect(id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={`${name} paleti`}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: theme.card, borderColor: active ? theme.text : theme.card },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.row}>
              <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                {name}
              </Text>
              <View style={[styles.check, active && { backgroundColor: theme.accent }]}>
                {active && <Ionicons name="checkmark" size={14} color={theme.onAccent} />}
              </View>
            </View>
            <View style={styles.dots}>
              {colors.map((hex, i) => (
                <View
                  key={i}
                  style={[styles.dot, { backgroundColor: hex, borderColor: theme.text + '26' }]}
                />
              ))}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexGrow: 1, flexBasis: '45%', borderRadius: 16, borderWidth: 2, padding: 12, gap: 10 },
  pressed: { opacity: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flex: 1, fontSize: 16, fontWeight: '600' },
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1 },
});

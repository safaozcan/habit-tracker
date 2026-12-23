import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useT } from './i18n';
import { PALETTES, paletteName, type PaletteId } from './palettes';
import type { Theme } from './theme';

type Props = {
  selected: PaletteId;
  theme: Theme;
  onSelect: (id: PaletteId) => void;
};

/** Renk paletlerini örnek renkleriyle gösteren kartlar */
export function PalettePicker({ selected, theme, onSelect }: Props) {
  const { t } = useT();
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {PALETTES.map((palette) => {
        const { id, habitColors } = palette;
        const name = paletteName(palette);
        const active = id === selected;
        return (
          <Pressable
            key={id}
            onPress={() => onSelect(id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={t('palette.label', { name })}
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
              {habitColors.map(({ hex }) => (
                <View
                  key={hex}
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
  // Her satırda 5 renk: 5 × 20 + 4 × 5. Geniş telefonda son satır yarım kalmasın.
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, width: 120 },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1 },
});

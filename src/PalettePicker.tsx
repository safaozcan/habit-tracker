import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useT } from './i18n';
import { getTheme, PALETTES, paletteName, type PaletteId } from './palettes';
import type { Theme } from './theme';

type Props = {
  selected: PaletteId;
  theme: Theme;
  /** Seçili görünüm koyu mu; kartlar paletlerin o görünümdeki zeminini gösterir. */
  isDark: boolean;
  onSelect: (id: PaletteId) => void;
};

/** Renk paletlerini kendi zemini ve renkleriyle gösteren kartlar */
export function PalettePicker({ selected, theme, isDark, onSelect }: Props) {
  const { t } = useT();
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {PALETTES.map((palette) => {
        const { id, habitColors } = palette;
        const name = paletteName(palette);
        const active = id === selected;
        const own = getTheme(id, isDark);
        return (
          <Pressable
            key={id}
            onPress={() => onSelect(id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={t('palette.label', { name })}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: own.background, borderColor: active ? theme.text : own.background },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.row}>
              <Text style={[styles.name, { color: own.text }]} numberOfLines={1}>
                {name}
              </Text>
              {/* key: zemin sonradan eklenince Android köşeleri yuvarlamıyor; seçim değişince kutu baştan çizilir. */}
              <View key={String(active)} style={[styles.check, active && { backgroundColor: own.accent }]}>
                {active && <Ionicons name="checkmark" size={14} color={own.onAccent} />}
              </View>
            </View>
            <View style={styles.dots}>
              {habitColors.map(({ hex }) => (
                <View
                  key={hex}
                  style={[styles.dot, { backgroundColor: hex, borderColor: own.text + '26' }]}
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

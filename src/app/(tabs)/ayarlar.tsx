import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_PARTS } from '../../cardParts';
import { useHabits } from '../../HabitsContext';
import { PalettePicker } from '../../PalettePicker';
import { Segments } from '../../Segments';
import type { ThemeMode } from '../../storage';
import { Toggle } from '../../Toggle';

const THEME_MODES: { id: ThemeMode; label: string }[] = [
  { id: 'system', label: 'Sistem' },
  { id: 'light', label: 'Açık' },
  { id: 'dark', label: 'Koyu' },
];

/** Seçimler hemen uygulanır ve saklanır. */
export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const {
    theme,
    palette,
    selectPalette,
    themeMode,
    selectThemeMode,
    hiddenParts,
    setPartVisible,
  } = useHabits();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
    >
      <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        Ayarlar
      </Text>
      <Text style={[styles.label, { color: theme.muted }]}>Renk paleti</Text>
      <PalettePicker selected={palette.id} theme={theme} onSelect={selectPalette} />

      <Text style={[styles.label, { color: theme.muted }]}>Tema</Text>
      <Segments
        options={THEME_MODES}
        selected={themeMode}
        theme={theme}
        onSelect={selectThemeMode}
      />

      <Text style={[styles.label, { color: theme.muted }]}>Kartlarda görünsün</Text>
      <View style={[styles.panel, { backgroundColor: theme.card }]}>
        {CARD_PARTS.map(({ id, label, note }) => (
          <View key={id} style={styles.row}>
            <View style={styles.texts}>
              <Text style={[styles.name, { color: theme.text }]}>{label}</Text>
              <Text style={[styles.note, { color: theme.muted }]}>{note}</Text>
            </View>
            <Toggle
              value={!hiddenParts.includes(id)}
              label={`Kartlarda göster: ${label}`}
              theme={theme}
              onChange={(visible) => setPartVisible(id, visible)}
            />
          </View>
        ))}
      </View>
      <Text style={[styles.note, styles.footnote, { color: theme.muted }]}>
        Seçimler bütün alışkanlıklara uygulanır. Kapattıkların yalnızca kartlardan kalkar,
        kayıtların silinmez. Geçmişe Özet sayfasından da ulaşabilirsin.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  title: { fontSize: 34, fontWeight: '800' },
  label: { fontSize: 14, fontWeight: '600', marginTop: 20, marginBottom: 8, marginLeft: 4 },
  panel: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
  footnote: { marginTop: 8, marginLeft: 4 },
});

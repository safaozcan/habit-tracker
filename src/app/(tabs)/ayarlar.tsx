import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_PARTS } from '../../cardParts';
import { useHabits } from '../../HabitsContext';
import { LANGUAGES, useT } from '../../i18n';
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
  const { t } = useT();
  const {
    theme,
    palette,
    themeMode,
    selectThemeMode,
    languageChoice,
    selectLanguage,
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
      <Pressable
        onPress={() => router.push('/paletler')}
        accessibilityRole="button"
        accessibilityLabel={`Renk paleti seç. Seçili: ${palette.name}`}
        style={({ pressed }) => [
          styles.panel,
          styles.row,
          styles.paletteButton,
          { backgroundColor: theme.card },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.dot, { backgroundColor: theme.accent }]} />
        <Text style={[styles.name, styles.texts, { color: theme.text }]}>Renk paleti seç</Text>
        <Text style={[styles.note, { color: theme.muted }]}>{palette.name}</Text>
        <Ionicons name="chevron-forward" size={18} color={theme.muted} />
      </Pressable>

      <Text style={[styles.label, { color: theme.muted }]}>Tema</Text>
      <Segments
        options={THEME_MODES}
        selected={themeMode}
        theme={theme}
        onSelect={selectThemeMode}
      />

      <Text style={[styles.label, { color: theme.muted }]}>{t('language.title')}</Text>
      <Segments
        options={[
          { id: 'system', label: t('language.system') },
          ...LANGUAGES.map(({ id, label }) => ({ id, label })),
        ]}
        selected={languageChoice}
        theme={theme}
        onSelect={selectLanguage}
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
  paletteButton: { paddingVertical: 16 },
  dot: { width: 20, height: 20, borderRadius: 10 },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
  footnote: { marginTop: 8, marginLeft: 4 },
});

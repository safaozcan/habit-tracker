import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHabits } from '../HabitsContext';
import { useT } from '../i18n';
import { PalettePicker } from '../PalettePicker';

/** Renk paleti seçimi. Seçim hemen uygulanır; sayfa, renkler denenebilsin diye açık kalır. */
export default function PalettesScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { theme, palette, selectPalette } = useHabits();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
      ]}
    >
      <View style={styles.row}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/ayarlar'))}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={[styles.round, { backgroundColor: theme.card }]}
        >
          <Ionicons name="arrow-back" size={20} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {t('settings.paletteSelect')}
        </Text>
      </View>
      <PalettePicker selected={palette.id} theme={theme} onSelect={selectPalette} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, fontSize: 24, fontWeight: '800' },
});

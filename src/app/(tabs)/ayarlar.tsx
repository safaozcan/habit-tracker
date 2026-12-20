import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_PARTS } from '../../cardParts';
import { useHabits } from '../../HabitsContext';

/** Seçimler hemen uygulanır ve saklanır. */
export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { theme, hiddenParts, setPartVisible } = useHabits();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
    >
      <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
        Ayarlar
      </Text>
      <Text style={[styles.label, { color: theme.muted }]}>Kartlarda görünsün</Text>
      <View style={[styles.panel, { backgroundColor: theme.card }]}>
        {CARD_PARTS.map(({ id, label, note }) => (
          <View key={id} style={styles.row}>
            <View style={styles.texts}>
              <Text style={[styles.name, { color: theme.text }]}>{label}</Text>
              <Text style={[styles.note, { color: theme.muted }]}>{note}</Text>
            </View>
            <Switch
              value={!hiddenParts.includes(id)}
              onValueChange={(visible) => setPartVisible(id, visible)}
              accessibilityLabel={`Kartlarda göster: ${label}`}
              trackColor={{ true: '#2B8A4B', false: theme.subtle }}
              thumbColor="#FFFFFF"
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

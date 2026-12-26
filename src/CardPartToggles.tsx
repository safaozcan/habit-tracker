import { StyleSheet, Text, View } from 'react-native';

import { CARD_PARTS } from './cardParts';
import { useHabits } from './HabitsContext';
import { useT } from './i18n';
import { Toggle } from './Toggle';

/** Kartlarda görünecek bölümlerin aç/kapa listesi; Ayarlar ve ilk kurulum ortak kullanır. */
export function CardPartToggles() {
  const { t } = useT();
  const { theme, hiddenParts, setPartVisible } = useHabits();
  return (
    <View style={[styles.panel, { backgroundColor: theme.card }]}>
      {CARD_PARTS.map(({ id, label, note }) => (
        <View key={id} style={styles.row}>
          <View style={styles.texts}>
            <Text style={[styles.name, { color: theme.text }]}>{label}</Text>
            <Text style={[styles.note, { color: theme.muted }]}>{note}</Text>
          </View>
          <Toggle
            value={!hiddenParts.includes(id)}
            label={t('settings.cardPartToggle', { part: label })}
            theme={theme}
            onChange={(visible) => setPartVisible(id, visible)}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
});

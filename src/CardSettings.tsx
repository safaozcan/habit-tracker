import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_PARTS, type CardPart } from './cardParts';
import type { Theme } from './theme';

type Props = {
  hiddenParts: CardPart[];
  theme: Theme;
  onChange: (part: CardPart, visible: boolean) => void;
  onClose: () => void;
};

/** Ana ekrandaki bütün kartlarda nelerin görüneceği; seçimler hemen uygulanır. */
export function CardSettings({ hiddenParts, theme, onChange, onClose }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.side} />
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          Kart görünümü
        </Text>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityRole="button"
          style={[styles.side, styles.right]}
        >
          <Text style={[styles.close, { color: theme.text }]}>Bitti</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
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
                onValueChange={(visible) => onChange(id, visible)}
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  side: { minWidth: 72 },
  right: { alignItems: 'flex-end' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  close: { fontSize: 16, fontWeight: '700' },
  content: { paddingHorizontal: 20 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 8, marginBottom: 8, marginLeft: 4 },
  panel: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
  footnote: { marginTop: 8, marginLeft: 4 },
});

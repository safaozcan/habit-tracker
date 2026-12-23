import Ionicons from '@expo/vector-icons/Ionicons';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { useHabits } from './HabitsContext';
import { useT } from './i18n';
import { CONTACT_URL, privacyUrl } from './links';

/** Ayarlar'ın sonundaki gizlilik politikası ve iletişim satırları; tarayıcıda açılır. */
export function AboutLinks() {
  const { t } = useT();
  const { theme, language } = useHabits();

  const open = (url: string) =>
    Linking.openURL(url).catch(() =>
      Alert.alert(t('about.openFailedTitle'), url, [{ text: t('about.ok') }], {
        userInterfaceStyle: theme.dark ? 'dark' : 'light',
      }),
    );

  const rows = [
    { icon: 'lock-closed-outline', name: t('about.privacy'), note: t('about.privacyNote'), url: privacyUrl(language) },
    { icon: 'chatbubble-outline', name: t('about.contact'), note: t('about.contactNote'), url: CONTACT_URL },
  ] as const;

  return (
    <>
      <Text style={[styles.label, { color: theme.muted }]}>{t('about.title')}</Text>
      <View style={[styles.panel, { backgroundColor: theme.card }]}>
        {rows.map(({ icon, name, note, url }) => (
          <Pressable
            key={icon}
            onPress={() => open(url)}
            accessibilityRole="link"
            accessibilityLabel={name}
            accessibilityHint={note}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Ionicons name={icon} size={22} color={theme.text} />
            <View style={styles.texts}>
              <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
              <Text style={[styles.note, { color: theme.muted }]}>{note}</Text>
            </View>
            <Ionicons name="open-outline" size={18} color={theme.muted} />
          </Pressable>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginTop: 20, marginBottom: 8, marginLeft: 4 },
  panel: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  pressed: { opacity: 0.6 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
});

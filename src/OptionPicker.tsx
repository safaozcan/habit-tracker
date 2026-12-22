import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from './i18n';
import { fold } from './presets';
import type { Theme } from './theme';

type Props = {
  title: string;
  /** Daha önce kullanılanlar; listenin başında gösterilir. */
  used: string[];
  options: string[];
  theme: Theme;
  onSelect: (name: string) => void;
  onCancel: () => void;
};

/** Aranabilir liste; listede olmayan ad yazılarak da seçilebilir. */
export function OptionPicker({ title, used, options, theme, onSelect, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const [query, setQuery] = useState('');

  const customName = query.trim();
  const words = fold(customName).split(/\s+/).filter(Boolean);
  const all = [...used, ...options.filter((option) => !used.includes(option))];
  const results = all.filter((option) => words.every((word) => fold(option).includes(word)));
  const isNew = customName !== '' && !all.some((option) => fold(option) === fold(customName));

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={onCancel} hitSlop={12} accessibilityRole="button" style={styles.side}>
          <Text style={[styles.back, { color: theme.muted }]}>{t('common.back')}</Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {title}
        </Text>
        <View style={styles.side} />
      </View>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('picker.search')}
        placeholderTextColor={theme.muted}
        accessibilityLabel={t('picker.search')}
        autoCorrect={false}
        maxLength={40}
        clearButtonMode="while-editing"
        returnKeyType="done"
        keyboardAppearance={theme.dark ? 'dark' : 'light'}
        style={[styles.search, { backgroundColor: theme.card, color: theme.text }]}
      />
      <FlatList
        data={results}
        keyExtractor={(item) => item}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        ListHeaderComponent={
          isNew ? (
            <Pressable
              onPress={() => onSelect(customName)}
              accessibilityRole="button"
              style={[styles.row, { backgroundColor: theme.accent }]}
            >
              <Text style={[styles.name, { color: theme.onAccent }]} numberOfLines={1}>
                {t('picker.add', { name: customName })}
              </Text>
            </Pressable>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            accessibilityLabel={item}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: theme.card },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
              {item}
            </Text>
            {used.includes(item) && (
              <Text style={[styles.used, { color: theme.muted }]}>{t('picker.used')}</Text>
            )}
          </Pressable>
        )}
      />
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
  back: { fontSize: 16 },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  search: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  list: { paddingHorizontal: 20, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 16 },
  pressed: { opacity: 0.6 },
  name: { flex: 1, fontSize: 16, fontWeight: '600' },
  used: { fontSize: 14 },
});

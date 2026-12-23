import { useEffect, useState } from 'react';
import { Pressable, ScrollView, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getCardColors, resolveHabitColor } from './habitColors';
import { HabitForm } from './HabitForm';
import type { Palette } from './palettes';
import { useT } from './i18n';
import {
  categoryLabel,
  isSameName,
  PRESET_CATEGORIES,
  presetName,
  presetUnit,
  searchPresets,
  type PresetCategory,
} from './presets';
import type { HabitDraft } from './storage';
import type { Theme } from './theme';
import { unitLabel } from './units';

type Props = {
  /** Takibi süren alışkanlıkların isimleri */
  takenNames: string[];
  theme: Theme;
  palette: Palette;
  onSave: (draft: HabitDraft) => void;
  onCancel: () => void;
  /** Android geri tuşunun yapacağı iş: formda listeye döner, listede sayfayı kapatır. */
  requestCloseRef: { current: () => void };
};

/** Önce hazır alışkanlık seçtirir, sonra seçimi doldurulmuş formda açar. */
export function NewHabit({
  takenNames,
  theme,
  palette,
  onSave,
  onCancel,
  requestCloseRef,
}: Props) {
  const insets = useSafeAreaInsets();
  // Dil açıkken değişirse hazır adlar yeniden çizilir.
  const { t, tp } = useT();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PresetCategory | null>(null);
  const [initial, setInitial] = useState<Partial<HabitDraft> | null>(null);

  useEffect(() => {
    // Form açıkken kapatmayı form belirler.
    if (!initial) requestCloseRef.current = onCancel;
  });

  if (initial) {
    return (
      <HabitForm
        habit={null}
        initial={initial}
        takenNames={takenNames}
        theme={theme}
        palette={palette}
        onSave={onSave}
        onCancel={() => setInitial(null)}
        requestCloseRef={requestCloseRef}
      />
    );
  }

  const customName = query.trim();
  const results = searchPresets(query);
  const isTaken = (name: string) => takenNames.some((taken) => isSameName(taken, name));
  // Aramada kategoriye bakılmaz; sonuçlar en iyi eşleşenden başlayarak tek listede gösterilir.
  const sections = customName
    ? [{ title: tp('newHabit.results', results.length), data: results }]
    : PRESET_CATEGORIES.filter(({ id }) => category === null || id === category).map(
        ({ id, emoji }) => ({
          title: `${emoji} ${categoryLabel(id)}`,
          data: results.filter((item) => item.category === id),
        }),
      );
  const customTaken = isTaken(customName);
  const chips = [
    { id: null, label: t('newHabit.all') },
    ...PRESET_CATEGORIES.map(({ id }) => ({ id, label: categoryLabel(id) })),
  ];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={onCancel} hitSlop={12} accessibilityRole="button" style={styles.side}>
          <Text style={[styles.cancel, { color: theme.muted }]}>{t('common.cancel')}</Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {t('newHabit.title')}
        </Text>
        <View style={styles.side} />
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('newHabit.searchPlaceholder')}
        placeholderTextColor={theme.muted}
        accessibilityLabel={t('newHabit.searchLabel')}
        autoCorrect={false}
        maxLength={50}
        clearButtonMode="while-editing"
        returnKeyType="search"
        keyboardAppearance={theme.dark ? 'dark' : 'light'}
        style={[styles.search, { backgroundColor: theme.card, color: theme.text }]}
      />

      {!customName && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
        >
          {chips.map(({ id, label }) => {
            const selected = id === category;
            return (
              <Pressable
                key={label}
                onPress={() => setCategory(id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.chip,
                  { backgroundColor: selected ? theme.accent : theme.card },
                  selected && { borderColor: theme.onAccent },
                ]}
              >
                <Text style={[styles.chipText, { color: selected ? theme.onAccent : theme.text }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <SectionList
        // Kategori değişince liste baştan başlasın.
        key={customName ? 'search' : category}
        sections={sections}
        stickySectionHeadersEnabled={false}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        ListHeaderComponent={
          <Pressable
            onPress={() => setInitial({ name: customName })}
            disabled={customTaken}
            accessibilityRole="button"
            accessibilityState={{ disabled: customTaken }}
            style={({ pressed }) => [
              styles.custom,
              { backgroundColor: theme.accent },
              pressed && styles.pressed,
              customTaken && styles.disabled,
            ]}
          >
            <Text style={[styles.customText, { color: theme.onAccent }]} numberOfLines={1}>
              {customTaken
                ? t('newHabit.alreadyAdded', { name: customName })
                : customName
                  ? t('newHabit.create', { name: customName })
                  : t('newHabit.createOwn')}
            </Text>
          </Pressable>
        }
        renderSectionHeader={({ section }) => (
          <Text
            style={[styles.section, { color: theme.muted }]}
            accessibilityRole={section.data.length > 0 ? 'header' : 'text'}
          >
            {section.data.length > 0
              ? section.title
              : t('newHabit.noResults')}
          </Text>
        )}
        renderItem={({ item }) => {
          const name = presetName(item.id) ?? '';
          return (
            <Pressable
              onPress={() => {
                const { id, category: _, ...draft } = item;
                setInitial({ ...draft, name: presetName(id) ?? '', presetId: id, unit: presetUnit(item) });
              }}
              disabled={isTaken(name)}
              accessibilityRole="button"
              accessibilityState={{ disabled: isTaken(name) }}
              accessibilityLabel={isTaken(name) ? t('newHabit.addedLabel', { name }) : name}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: theme.card },
                pressed && styles.pressed,
                isTaken(name) && styles.disabled,
              ]}
            >
              <View
                style={[
                  styles.emojiBox,
                  {
                    backgroundColor: getCardColors(
                      resolveHabitColor(item.color, palette),
                      palette,
                      theme,
                    ).badge,
                  },
                ]}
              >
                <Text style={styles.emoji}>{item.emoji}</Text>
              </View>
              <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
                {name}
              </Text>
              <Text style={[styles.unit, { color: theme.muted }]}>
                {isTaken(name)
                  ? t('newHabit.added')
                  : item.skipAmount
                    ? t('newHabit.oneTap')
                    : unitLabel(presetUnit(item))}
              </Text>
            </Pressable>
          );
        }}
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
  cancel: { fontSize: 16 },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  search: {
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 17,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  // Uzun liste bu satırı ezmesin.
  chipScroll: { flexGrow: 0, flexShrink: 0, marginBottom: 12 },
  chips: { gap: 8, paddingHorizontal: 20 },
  // Çerçeve: bazı pastel paletlerde seçili renk zeminden zor ayrılıyor.
  chip: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { fontSize: 15, fontWeight: '600' },
  list: { paddingHorizontal: 20, gap: 8 },
  custom: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, alignItems: 'center' },
  customText: { fontSize: 16, fontWeight: '700' },
  section: { fontSize: 14, fontWeight: '600', marginTop: 16, marginLeft: 4 },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.45 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 12 },
  emojiBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 20 },
  name: { flex: 1, fontSize: 16, fontWeight: '600' },
  unit: { fontSize: 14 },
});

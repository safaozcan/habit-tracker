import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatLong, formatMonth } from './dates';
import { useT } from './i18n';
import type { CopyDay, ListField, Row } from './templates';
import type { Theme } from './theme';

type Props = {
  field: ListField;
  /** Yeniden eskiye */
  days: CopyDay[];
  /** Düzenlenen günde zaten ekli olanlar; ikinci kez kopyalanmaz. */
  taken: string[];
  theme: Theme;
  onSelect: (day: CopyDay) => void;
  onCancel: () => void;
};

/** Öğeleri kopyalanacak günü seçtirir; dokunulan günün içeriği açılır. */
export function CopyDayPicker({ field, days, taken, theme, onSelect, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  const { t, tp } = useT();
  const [type, setType] = useState<string | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);

  const types = [...new Set(days.flatMap((item) => item.type ?? []))];
  const shown = days.filter((item) => type === null || item.type === type);
  const chips = [
    { id: null, label: t('copyDay.all') },
    ...types.map((item) => ({ id: item, label: item })),
  ];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={onCancel} hitSlop={12} accessibilityRole="button" style={styles.side}>
          <Text style={[styles.back, { color: theme.muted }]}>{t('common.back')}</Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {t('copyDay.title')}
        </Text>
        <View style={styles.side} />
      </View>

      {types.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chips}
        >
          {chips.map(({ id, label }) => {
            const selected = id === type;
            return (
              <Pressable
                key={id ?? ''}
                onPress={() => setType(id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.chip, { backgroundColor: selected ? theme.accent : theme.card }]}
              >
                <Text style={[styles.strong, { color: selected ? theme.onAccent : theme.text }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <FlatList
        data={shown}
        extraData={openDay}
        keyExtractor={({ day }) => day}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
        renderItem={({ item, index }) => {
          const open = item.day === openDay;
          const month = item.day.slice(0, 7);
          const newMonth = index === 0 || shown[index - 1].day.slice(0, 7) !== month;
          const count = item.items.filter(({ name }) => !taken.includes(name)).length;
          return (
            <>
              {newMonth && (
                <Text style={[styles.month, { color: theme.muted }]} accessibilityRole="header">
                  {formatMonth(item.day)}
                </Text>
              )}
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: open ? theme.text : theme.card },
                ]}
              >
                <Pressable
                  onPress={() => setOpenDay(open ? null : item.day)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  style={styles.summary}
                >
                  <View style={styles.row}>
                    <Text style={[styles.day, { color: theme.text }]}>{formatLong(item.day)}</Text>
                    {item.type && (
                      <View style={[styles.tag, { backgroundColor: theme.subtle }]}>
                        <Text style={[styles.tagText, { color: theme.text }]} numberOfLines={1}>
                          {item.type}
                        </Text>
                      </View>
                    )}
                  </View>
                  {open ? (
                    item.items.map(({ name, ...rest }, i) => (
                      <View key={i} style={styles.row}>
                        <Text style={[styles.name, { color: theme.text }]}>{name}</Text>
                        <Text style={[styles.sets, { color: theme.muted }]}>
                          {field.describeRows(rest[field.rows.key] as Row[])}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text style={[styles.text, { color: theme.muted }]} numberOfLines={2}>
                      {item.items.map(({ name }) => name).join(', ')}
                    </Text>
                  )}
                </Pressable>
                {open && (
                  <>
                    <Pressable
                      onPress={() => onSelect(item)}
                      disabled={count === 0}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: count === 0 }}
                      style={({ pressed }) => [
                        styles.copy,
                        { backgroundColor: theme.accent },
                        pressed && styles.pressed,
                        count === 0 && styles.disabled,
                      ]}
                    >
                      <Text style={[styles.copyText, { color: theme.onAccent }]}>
                        {tp('copyDay.copy', count)}
                      </Text>
                    </Pressable>
                    <Text style={[styles.text, { color: theme.muted }]}>
                      {t(count === 0 ? 'copyDay.nothing' : 'copyDay.hint')}
                    </Text>
                  </>
                )}
              </View>
            </>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16 },
  side: { minWidth: 72 },
  back: { fontSize: 16 },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  chipScroll: { flexGrow: 0, flexShrink: 0, marginBottom: 4 },
  chips: { gap: 8, paddingHorizontal: 20 },
  chip: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  strong: { fontSize: 14, fontWeight: '600' },
  list: { paddingHorizontal: 20, gap: 12 },
  month: { fontSize: 14, fontWeight: '600', marginTop: 8, marginBottom: 8, marginLeft: 4 },
  card: { borderRadius: 20, borderWidth: 2, padding: 14, gap: 12 },
  summary: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  day: { flex: 1, fontSize: 16, fontWeight: '700' },
  tag: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, maxWidth: '45%' },
  tagText: { fontSize: 13, fontWeight: '600' },
  name: { flex: 1, fontSize: 14 },
  sets: { flex: 1, fontSize: 14, textAlign: 'right' },
  text: { fontSize: 14 },
  copy: { borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  copyText: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.35 },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatLong } from './dates';
import { getLanguageTag, useT } from './i18n';
import { getDayHabits } from './periodSummary';
import { getDaySummary } from './records';
import type { Habit } from './storage';
import type { Theme } from './theme';
import { habitName } from './habitName';

type Props = {
  visible: boolean;
  habits: Habit[];
  day: string;
  today: string;
  theme: Theme;
  onClose: () => void;
};

/** Bir günde yapılan ve yapılmayan alışkanlıklar; yalnızca gösterir. */
export function DaySheet({ visible, onClose, ...content }: Props) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <Content {...content} onClose={onClose} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Content({ habits, day, today, theme, onClose }: Omit<Props, 'visible'>) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { done, missed } = getDayHabits(habits, day, today);

  const section = (title: string, items: Habit[], isDone: boolean) =>
    items.length > 0 && (
      <View style={styles.section}>
        <Text style={[styles.label, { color: theme.muted }]} accessibilityRole="header">
          {title} ({items.length})
        </Text>
        {items.map((habit) => {
          const summary = getDaySummary(habit, day);
          const note = habit.notes?.[day];
          return (
            <View
              key={habit.id}
              accessible
              accessibilityLabel={[habitName(habit), title.toLocaleLowerCase(getLanguageTag()), summary, note]
                .filter(Boolean)
                .join(', ')}
              style={[styles.row, { backgroundColor: theme.card }]}
            >
              <Text style={styles.emoji}>{habit.emoji}</Text>
              <View style={styles.texts}>
                <Text style={[styles.name, { color: theme.text }]}>{habitName(habit)}</Text>
                {summary && <Text style={[styles.note, { color: theme.muted }]}>{summary}</Text>}
                {note && <Text style={[styles.note, { color: theme.muted }]}>📝 {note}</Text>}
              </View>
              {isDone && <Ionicons name="checkmark" size={20} color={theme.text} />}
            </View>
          );
        })}
      </View>
    );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.side} />
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {formatLong(day)}
        </Text>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityRole="button"
          style={[styles.side, styles.right]}
        >
          <Text style={[styles.close, { color: theme.text }]}>{t('common.close')}</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        {section(t('daySheet.done'), done, true)}
        {section(t('daySheet.missed'), missed, false)}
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
    paddingVertical: 12,
  },
  side: { minWidth: 64 },
  right: { alignItems: 'flex-end', paddingVertical: 4 },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  close: { fontSize: 16, fontWeight: '700' },
  content: { paddingHorizontal: 20 },
  section: { gap: 8, marginTop: 12 },
  label: { fontSize: 14, fontWeight: '600', marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
  emoji: { fontSize: 22 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatLong } from './dates';
import { getLanguageTag, useT } from './i18n';
import { OneLine } from './OneLine';
import { getDayHabits } from './periodSummary';
import { getDaySummary } from './records';
import { Sheet } from './Sheet';
import { SheetHeader } from './SheetHeader';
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

/** Bir günde yapılanlar ve planda olan diğer alışkanlıklar; yalnızca gösterir. */
export function DaySheet({ visible, onClose, ...content }: Props) {
  return (
    <Sheet visible={visible} onRequestClose={onClose}>
      <Content {...content} onClose={onClose} />
    </Sheet>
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
                <OneLine style={[styles.name, { color: theme.text }]}>{habitName(habit)}</OneLine>
                {summary && <OneLine style={[styles.note, { color: theme.muted }]}>{summary}</OneLine>}
                {note && <OneLine style={[styles.note, { color: theme.muted }]}>📝 {note}</OneLine>}
              </View>
              {isDone && <Ionicons name="checkmark" size={20} color={theme.text} />}
            </View>
          );
        })}
      </View>
    );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <SheetHeader
        title={formatLong(day)}
        theme={theme}
        right={{ label: t('common.close'), onPress: onClose }}
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        {section(t('daySheet.done'), done, true)}
        {section(t('daySheet.planned'), missed, false)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 20 },
  section: { gap: 8, marginTop: 12 },
  label: { fontSize: 14, fontWeight: '600', marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
  emoji: { fontSize: 22 },
  texts: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  note: { fontSize: 14 },
});

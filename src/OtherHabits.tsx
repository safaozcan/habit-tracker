import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatWeekdays, goalOn } from './goals';
import { useT } from './i18n';
import { OneLine } from './OneLine';
import type { Habit } from './storage';
import { Tap } from './Tap';
import type { Theme } from './theme';
import { habitName } from './habitName';

type Props = {
  /** Seçili günde planda olmayanlar */
  habits: Habit[];
  day: string;
  theme: Theme;
  onOpen: (habit: Habit) => void;
};

/** Haftanın başka günlerine kurulan alışkanlıklar; kapalı durur, günü gelmeden de açılabilsinler. */
export function OtherHabits({ habits, day, theme, onOpen }: Props) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.section}>
      <Tap
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.toggle}
      >
        <OneLine style={[styles.title, { color: theme.muted }]}>
          {t('otherHabits.title', { count: habits.length })}
        </OneLine>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={theme.muted} />
      </Tap>
      {open &&
        habits.map((habit) => {
          const days = formatWeekdays(goalOn(habit, day).weekdays ?? []);
          return (
            <Pressable
              key={habit.id}
              onPress={() => onOpen(habit)}
              accessibilityRole="button"
              accessibilityLabel={`${habitName(habit)}, ${days}`}
              accessibilityHint={t('card.opensHistory')}
              style={({ pressed }) => [
                styles.row,
                { backgroundColor: theme.card },
                pressed && styles.pressed,
              ]}
            >
              <OneLine style={[styles.name, { color: theme.text }]}>
                {habit.emoji} {habitName(habit)}
              </OneLine>
              <Text style={[styles.days, { color: theme.muted }]}>{days}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.muted} />
            </Pressable>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8, marginTop: 12 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, marginLeft: 4 },
  title: { fontSize: 14, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pressed: { opacity: 0.6 },
  name: { flex: 1, fontSize: 15, fontWeight: '600' },
  days: { flexShrink: 1, fontSize: 14 },
});

import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmountDialog } from '../AmountDialog';
import { formatLong } from '../dates';
import { HabitCard } from '../HabitCard';
import { HabitForm } from '../HabitForm';
import { useHabits } from '../HabitsContext';
import { NewHabit } from '../NewHabit';
import type { Habit, HabitDraft, ThemeMode } from '../storage';

const THEME_LABELS: Record<ThemeMode, string> = {
  system: '🌗 Otomatik',
  light: '☀️ Açık',
  dark: '🌙 Koyu',
};

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const {
    habits,
    today,
    theme,
    themeMode,
    cycleTheme,
    addHabit,
    updateHabit,
    deleteHabit,
    markDay,
  } = useHabits();
  // Form kapanırken içeriği kaybolmasın diye görünürlük ayrı tutulur.
  const [form, setForm] = useState<{ visible: boolean; habit: Habit | null }>({
    visible: false,
    habit: null,
  });
  // Miktarı girilen alışkanlık; gün, pencere açıkken gece yarısı geçse de sabit kalır.
  const [marking, setMarking] = useState<{ habit: Habit; day: string } | null>(null);

  const closeForm = () => setForm((current) => ({ ...current, visible: false }));

  const saveForm = (draft: HabitDraft) => {
    if (form.habit) updateHabit(form.habit.id, draft);
    else addHabit(draft);
    closeForm();
  };

  const deleteFromForm = () => {
    if (form.habit) deleteHabit(form.habit.id);
    closeForm();
  };

  const saveMark = (amount: number | null) => {
    if (marking) markDay(marking.habit.id, marking.day, amount);
    setMarking(null);
  };

  const doneCount = habits.filter((habit) => habit.done[today]).length;
  const allDone = habits.length > 0 && doneCount === habits.length;

  const header = (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.headerTexts}>
          <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
            Bugün
          </Text>
          <Text style={[styles.date, { color: theme.muted }]}>{formatLong(today)}</Text>
        </View>
        <Pressable
          onPress={cycleTheme}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Tema: ${THEME_LABELS[themeMode]}. Değiştirmek için dokun`}
          style={[styles.themeButton, { backgroundColor: theme.card }]}
        >
          <Text style={[styles.themeText, { color: theme.text }]}>{THEME_LABELS[themeMode]}</Text>
        </Pressable>
      </View>
      {habits.length > 0 && (
        <View style={styles.progress}>
          <Text style={[styles.progressText, { color: theme.muted }]}>
            {allDone ? 'Hepsi tamam, harikasın! 🎉' : `${doneCount} / ${habits.length} tamamlandı`}
          </Text>
          <View style={[styles.track, { backgroundColor: theme.subtle }]}>
            <View
              style={[
                styles.fill,
                { backgroundColor: theme.accent, width: `${(doneCount / habits.length) * 100}%` },
              ]}
            />
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <FlatList
        data={habits}
        keyExtractor={(habit) => habit.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🌱</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Henüz alışkanlık yok</Text>
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              Küçük bir adımla başla: ilk alışkanlığını ekle.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <HabitCard
            habit={item}
            today={today}
            theme={theme}
            onMark={() => {
              if (item.skipAmount) markDay(item.id, today, item.done[today] ? null : 1);
              else setMarking({ habit: item, day: today });
            }}
            onEdit={() => setForm({ visible: true, habit: item })}
          />
        )}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 16 }]}
      />
      <Pressable
        onPress={() => setForm({ visible: true, habit: null })}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.add,
          { backgroundColor: theme.accent },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.addText, { color: theme.onAccent }]}>+ Alışkanlık ekle</Text>
      </Pressable>

      {marking && (
        <AmountDialog
          habit={marking.habit}
          amount={marking.habit.done[marking.day]}
          theme={theme}
          onSave={saveMark}
          onClear={() => saveMark(null)}
          onCancel={() => setMarking(null)}
        />
      )}

      <Modal
        visible={form.visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeForm}
      >
        <SafeAreaProvider>
          {form.habit ? (
            <HabitForm
              habit={form.habit}
              theme={theme}
              onSave={saveForm}
              onDelete={deleteFromForm}
              onCancel={closeForm}
            />
          ) : (
            <NewHabit theme={theme} onSave={saveForm} onCancel={closeForm} />
          )}
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 96, gap: 12 },
  header: { gap: 20, marginBottom: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headerTexts: { flex: 1 },
  title: { fontSize: 34, fontWeight: '800' },
  date: { fontSize: 16, marginTop: 2 },
  themeButton: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, marginTop: 4 },
  themeText: { fontSize: 14, fontWeight: '600' },
  progress: { gap: 8 },
  progressText: { fontSize: 14, fontWeight: '600' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  empty: { alignItems: 'center', paddingTop: 96, gap: 8 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  emptyText: { fontSize: 16, textAlign: 'center' },
  add: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    borderRadius: 28,
    paddingHorizontal: 26,
    paddingVertical: 16,
  },
  addText: { fontSize: 16, fontWeight: '700' },
  pressed: { opacity: 0.7 },
});

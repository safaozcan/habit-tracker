import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CardSettings } from '../../CardSettings';
import { formatLong, isDone } from '../../dates';
import { DetailSheet } from '../../DetailSheet';
import { HabitCard } from '../../HabitCard';
import { HabitForm } from '../../HabitForm';
import { useHabits } from '../../HabitsContext';
import { NewHabit } from '../../NewHabit';
import { confirmUnmark } from '../../records';
import type { Habit, HabitDraft, ThemeMode } from '../../storage';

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
    hiddenParts,
    setPartVisible,
    addHabit,
    updateHabit,
    deleteHabit,
    markDay,
    saveDetails,
  } = useHabits();
  // Form kapanırken içeriği kaybolmasın diye görünürlük ayrı tutulur.
  const [form, setForm] = useState<{ visible: boolean; habit: Habit | null }>({
    visible: false,
    habit: null,
  });
  // Detayı girilen alışkanlık; gün, sayfa açıkken gece yarısı geçse de sabit kalır.
  const [detail, setDetail] = useState({ visible: false, habitId: '', day: today });

  const [settingsVisible, setSettingsVisible] = useState(false);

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

  const toggleToday = (habit: Habit) => {
    if (isDone(habit.done, today)) {
      confirmUnmark(habit, today, theme, () => markDay(habit.id, today, false));
    } else {
      markDay(habit.id, today, true);
    }
  };

  const closeDetail = () => setDetail((current) => ({ ...current, visible: false }));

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
        <Pressable
          onPress={() => setSettingsVisible(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Kart görünümünü ayarla"
          style={({ pressed }) => [
            styles.settingsButton,
            { backgroundColor: theme.card },
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="settings-outline" size={20} color={theme.text} />
        </Pressable>
      </View>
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
            hiddenParts={hiddenParts}
            onMark={() => toggleToday(item)}
            onDetails={() => setDetail({ visible: true, habitId: item.id, day: today })}
            onHistory={() => router.push({ pathname: '/gecmis/[id]', params: { id: item.id } })}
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

      <DetailSheet
        visible={detail.visible}
        habit={habits.find((habit) => habit.id === detail.habitId)}
        day={detail.day}
        theme={theme}
        onSave={(details) => {
          saveDetails(detail.habitId, detail.day, details);
          closeDetail();
        }}
        onClose={closeDetail}
      />

      <Modal
        visible={settingsVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <SafeAreaProvider>
          <CardSettings
            hiddenParts={hiddenParts}
            theme={theme}
            onChange={setPartVisible}
            onClose={() => setSettingsVisible(false)}
          />
        </SafeAreaProvider>
      </Modal>

      <Modal
        visible={form.visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeForm}
      >
        <SafeAreaProvider>
          {form.habit ? (
            <HabitForm
              key={form.habit.id}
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
  header: { marginBottom: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headerTexts: { flex: 1 },
  title: { fontSize: 34, fontWeight: '800' },
  date: { fontSize: 16, marginTop: 2 },
  themeButton: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, marginTop: 4 },
  settingsButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeText: { fontSize: 14, fontWeight: '600' },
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

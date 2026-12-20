import { router, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { addDays, dayLong, formatLong, formatShort, isDone } from '../../dates';
import { DayStrip } from '../../DayStrip';
import { DetailSheet } from '../../DetailSheet';
import { HabitCard } from '../../HabitCard';
import { HabitForm } from '../../HabitForm';
import { useHabits } from '../../HabitsContext';
import { NewHabit } from '../../NewHabit';
import { confirmUnmark } from '../../records';
import { firstDay } from '../../stats';
import type { Habit, HabitDraft, ThemeMode } from '../../storage';

const THEME_LABELS: Record<ThemeMode, string> = {
  system: '🌗 Sistem',
  light: '☀️ Açık',
  dark: '🌙 Koyu',
};

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const {
    habits,
    today,
    theme,
    palette,
    themeMode,
    cycleTheme,
    hiddenParts,
    addHabit,
    updateHabit,
    deleteHabit,
    markDay,
    saveDetails,
  } = useHabits();
  // null: bugün. Böylece gece yarısı geçince sayfa kendiliğinden yeni güne geçer.
  const [pastDay, setPastDay] = useState<string | null>(null);
  const day = pastDay ?? today;
  const dayName = day === today ? 'Bugün' : day === addDays(today, -1) ? 'Dün' : null;
  // Seçili günde henüz başlamamış alışkanlıklar gösterilmez.
  const dayHabits = habits.filter((habit) => firstDay(habit) <= day);
  // Form kapanırken içeriği kaybolmasın diye görünürlük ayrı tutulur.
  const [form, setForm] = useState<{ visible: boolean; habit: Habit | null }>({
    visible: false,
    habit: null,
  });
  // Detayı girilen alışkanlık; gün, sayfa açıkken gece yarısı geçse de sabit kalır.
  const [detail, setDetail] = useState({ visible: false, habitId: '', day: today });

  // Bugün zaten açıkken alttaki "+" düğmesine dokunmak yeni alışkanlık ekler.
  const navigation = useNavigation();
  useEffect(
    () =>
      navigation.addListener('tabPress' as never, () => {
        if (navigation.isFocused()) setForm({ visible: true, habit: null });
      }),
    [navigation],
  );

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

  const toggleDay = (habit: Habit) => {
    if (isDone(habit.done, day)) {
      confirmUnmark(habit, day, theme, () => markDay(habit.id, day, false));
    } else {
      markDay(habit.id, day, true);
    }
  };

  const closeDetail = () => setDetail((current) => ({ ...current, visible: false }));

  const header = (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.headerTexts}>
          <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
            {dayName ?? formatShort(day)}
          </Text>
          <Text style={[styles.date, { color: theme.muted }]}>
            {dayName ? formatLong(day) : dayLong(day)}
          </Text>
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
      <DayStrip
        habits={habits}
        today={today}
        day={day}
        theme={theme}
        onSelect={(selected) => setPastDay(selected === today ? null : selected)}
      />
    </View>
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <FlatList
        data={dayHabits}
        keyExtractor={(habit) => habit.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>{habits.length > 0 ? '🗓️' : '🌱'}</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {habits.length > 0 ? 'Bu günde alışkanlık yok' : 'Henüz alışkanlık yok'}
            </Text>
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              {habits.length > 0
                ? 'Alışkanlıkların bu tarihten sonra başladı.'
                : 'Küçük bir adımla başla: aşağıdaki + ile ilk alışkanlığını ekle.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <HabitCard
            habit={item}
            today={today}
            day={day}
            theme={theme}
            palette={palette}
            hiddenParts={hiddenParts}
            onMark={() => toggleDay(item)}
            onDetails={() => setDetail({ visible: true, habitId: item.id, day })}
            onHistory={() => router.push({ pathname: '/gecmis/[id]', params: { id: item.id } })}
            onEdit={() => setForm({ visible: true, habit: item })}
          />
        )}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 16 }]}
      />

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
              palette={palette}
              onSave={saveForm}
              onDelete={deleteFromForm}
              onCancel={closeForm}
            />
          ) : (
            <NewHabit theme={theme} palette={palette} onSave={saveForm} onCancel={closeForm} />
          )}
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 24, gap: 12 },
  header: { gap: 16, marginBottom: 4 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  headerTexts: { flex: 1 },
  title: { fontSize: 34, fontWeight: '800' },
  date: { fontSize: 16, marginTop: 2 },
  themeButton: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, marginTop: 4 },
  themeText: { fontSize: 14, fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 64, gap: 8 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  emptyText: { fontSize: 16, textAlign: 'center' },
  pressed: { opacity: 0.7 },
});

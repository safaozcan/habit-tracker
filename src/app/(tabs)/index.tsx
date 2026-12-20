import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Sortable from 'react-native-sortables';

import { addDays, dayLong, formatLong, formatShort, isDone } from '../../dates';
import { DayStrip } from '../../DayStrip';
import { DetailSheet } from '../../DetailSheet';
import { HabitCard } from '../../HabitCard';
import { useHabits } from '../../HabitsContext';
import { NewHabit } from '../../NewHabit';
import { isSameName } from '../../presets';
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
    allHabits,
    today,
    theme,
    palette,
    themeMode,
    cycleTheme,
    hiddenParts,
    addHabit,
    restoreHabit,
    reorderHabits,
    markDay,
    saveDetails,
  } = useHabits();
  // null: bugün. Böylece gece yarısı geçince sayfa kendiliğinden yeni güne geçer.
  const [pastDay, setPastDay] = useState<string | null>(null);
  const day = pastDay ?? today;
  const dayName = day === today ? 'Bugün' : day === addDays(today, -1) ? 'Dün' : null;
  // Seçili günde henüz başlamamış alışkanlıklar gösterilmez.
  const dayHabits = habits.filter((habit) => firstDay(habit) <= day);
  const [adding, setAdding] = useState(false);
  // Detayı girilen alışkanlık; gün, sayfa açıkken gece yarısı geçse de sabit kalır.
  const [detail, setDetail] = useState({ visible: false, habitId: '', day: today });

  // Bugün zaten açıkken alttaki "+" düğmesine dokunmak yeni alışkanlık ekler.
  const navigation = useNavigation();
  useEffect(
    () =>
      navigation.addListener('tabPress' as never, () => {
        if (navigation.isFocused()) setAdding(true);
      }),
    [navigation],
  );

  const closeForm = () => setAdding(false);

  const saveNew = (draft: HabitDraft) => {
    const finish = (action: () => void) => () => {
      action();
      closeForm();
    };
    // Aynı isimde silinmişler varsa en son silineni
    const deleted = allHabits
      .filter((habit) => habit.deletedOn && isSameName(habit.name, draft.name))
      .sort((a, b) => (a.deletedOn! < b.deletedOn! ? 1 : -1))[0];
    if (!deleted) {
      finish(() => addHabit(draft))();
      return;
    }
    const unitChanges = !draft.skipAmount && draft.unit !== deleted.unit;
    Alert.alert(
      'Eski kayıtlarla devam edilsin mi?',
      `“${deleted.name}” alışkanlığını daha önce silmiştin, kayıtları duruyor. Devam edersen silik kaldığı günler yapılmamış sayılır.${
        unitChanges ? ` Eski sayılar “${draft.unit}” birimiyle gösterilir.` : ''
      }`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Sıfırdan başla', onPress: finish(() => addHabit(draft)) },
        {
          text: 'Eski kayıtlarla devam et',
          onPress: finish(() => restoreHabit(deleted.id, draft)),
        },
      ],
      { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
    );
  };

  const toggleDay = (habit: Habit) => {
    if (isDone(habit.done, day)) {
      confirmUnmark(habit, day, theme, () => markDay(habit.id, day, false));
    } else {
      markDay(habit.id, day, true);
    }
  };

  // Kart bırakılırken parmağın kalkması, kartın düğmelerine dokunma sayılmasın.
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const dragging = useRef(false);
  const unlessDragging = (action: () => void) => () => {
    if (!dragging.current) action();
  };

  const moveHabit = (id: string, direction: -1 | 1) => {
    const ids = dayHabits.map((habit) => habit.id);
    const from = ids.indexOf(id);
    const to = from + direction;
    if (to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    reorderHabits(ids);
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
      <Animated.ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 16 }]}
      >
        {header}
        {dayHabits.length === 0 ? (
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
        ) : (
          <Sortable.Grid
            data={dayHabits}
            keyExtractor={(habit) => habit.id}
            columns={1}
            rowGap={12}
            scrollableRef={scrollRef}
            dragActivationDelay={250}
            overDrag="vertical"
            activeItemScale={1.03}
            itemEntering={null}
            itemExiting={null}
            onDragStart={() => {
              dragging.current = true;
            }}
            onDragEnd={({ data }) => {
              reorderHabits(data.map((habit) => habit.id));
              setTimeout(() => {
                dragging.current = false;
              }, 100);
            }}
            renderItem={({ item }) => (
              <HabitCard
                habit={item}
                today={today}
                day={day}
                theme={theme}
                palette={palette}
                hiddenParts={hiddenParts}
                onMark={unlessDragging(() => toggleDay(item))}
                onDetails={unlessDragging(() =>
                  setDetail({ visible: true, habitId: item.id, day }),
                )}
                onHistory={unlessDragging(() =>
                  router.push({ pathname: '/gecmis/[id]', params: { id: item.id } }),
                )}
                onMove={(direction) => moveHabit(item.id, direction)}
              />
            )}
          />
        )}
      </Animated.ScrollView>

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
        visible={adding}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeForm}
      >
        <SafeAreaProvider>
          <NewHabit
            takenNames={habits.map((habit) => habit.name)}
            theme={theme}
            palette={palette}
            onSave={saveNew}
            onCancel={closeForm}
          />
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

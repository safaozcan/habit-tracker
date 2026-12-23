import { router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Sortable from 'react-native-sortables';

import { addDays, dayLong, formatLong, formatShort, isDone } from '../../dates';
import { groupByDay } from '../../dayGroups';
import { useT } from '../../i18n';
import { DayStrip } from '../../DayStrip';
import { HabitCard } from '../../HabitCard';
import { useHabits } from '../../HabitsContext';
import { NewHabit } from '../../NewHabit';
import { OtherHabits } from '../../OtherHabits';
import { habitName } from '../../habitName';
import { isSameName } from '../../presets';
import { confirmUnmark } from '../../records';
import type { Habit, HabitDraft } from '../../storage';
import { normalizeUnit, unitLabel } from '../../units';

export default function TodayScreen() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const {
    habits,
    allHabits,
    today,
    theme,
    palette,
    hiddenParts,
    addHabit,
    restoreHabit,
    reorderHabits,
    markDay,
    addToDay,
  } = useHabits();
  // null: bugün. Böylece gece yarısı geçince sayfa kendiliğinden yeni güne geçer.
  const [pastDay, setPastDay] = useState<string | null>(null);
  const day = pastDay ?? today;
  const dayName =
    day === today
      ? t('today.dayToday')
      : day === addDays(today, -1)
        ? t('today.dayYesterday')
        : null;
  const { planned, paused, otherDays } = groupByDay(habits, day);
  const dayDone = planned.filter((habit) => isDone(habit.done, day)).length;
  const [adding, setAdding] = useState(false);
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
  const requestCloseRef = useRef(closeForm);

  const saveNew = (draft: HabitDraft) => {
    const finish = (action: () => void) => () => {
      action();
      closeForm();
    };
    // Aynı isimde silinmişler varsa en son silineni
    const deleted = allHabits
      .filter((habit) => habit.deletedOn && isSameName(habitName(habit), draft.name))
      .sort((a, b) => (a.deletedOn! < b.deletedOn! ? 1 : -1))[0];
    if (!deleted) {
      finish(() => addHabit(draft))();
      return;
    }
    const unitChanges = !draft.skipAmount && normalizeUnit(draft.unit) !== normalizeUnit(deleted.unit);
    Alert.alert(
      t('today.restoreTitle'),
      unitChanges
        ? t('today.restoreMessageUnit', { name: habitName(deleted), unit: unitLabel(draft.unit) })
        : t('today.restoreMessage', { name: habitName(deleted) }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('today.startFresh'), onPress: finish(() => addHabit(draft)) },
        {
          text: t('today.keepRecords'),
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
  const unlessDragging =
    <T extends unknown[]>(action: (...args: T) => void) =>
    (...args: T) => {
      if (!dragging.current) action(...args);
    };

  const moveHabit = (id: string, direction: -1 | 1) => {
    const ids = planned.map((habit) => habit.id);
    const from = ids.indexOf(id);
    const to = from + direction;
    if (to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    reorderHabits(ids);
  };

  const emptyKey =
    day === today ? 'today.emptyToday' : dayName ? 'today.emptyYesterday' : 'today.emptyOtherDay';

  const header = (
    <View style={styles.header}>
      <View>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
            {dayName ?? formatShort(day)}
          </Text>
          {planned.length > 0 && (
            <Text
              style={[styles.status, { color: theme.text }]}
              accessibilityLabel={t('today.statusLabel', { total: planned.length, done: dayDone })}
            >
              {t('today.status', { done: dayDone, total: planned.length })}
              {dayDone === planned.length ? ' ✓' : ''}
            </Text>
          )}
        </View>
        <Text style={[styles.date, { color: theme.muted }]}>
          {dayName ? formatLong(day) : dayLong(day)}
        </Text>
      </View>
      <DayStrip
        habits={habits}
        today={today}
        day={day}
        theme={theme}
        palette={palette}
        onSelect={(selected) => setPastDay(selected === today ? null : selected)}
      />
    </View>
  );

  const openHistory = (habit: Habit) =>
    router.push({ pathname: '/gecmis/[id]', params: { id: habit.id, gun: day } });

  const renderCard = (habit: Habit, onMove?: (direction: -1 | 1) => void) => (
    <HabitCard
      habit={habit}
      today={today}
      day={day}
      theme={theme}
      palette={palette}
      hiddenParts={hiddenParts}
      onMark={unlessDragging(() => toggleDay(habit))}
      onAdd={unlessDragging((step: number) => addToDay(habit.id, day, step))}
      onHistory={unlessDragging(() => openHistory(habit))}
      onMove={onMove}
    />
  );

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <Animated.ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.list, { paddingTop: insets.top + 16 }]}
      >
        {header}
        {planned.length + paused.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>{habits.length > 0 ? '🗓️' : '🌱'}</Text>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {habits.length > 0 ? t(emptyKey) : t('today.emptyNone')}
            </Text>
            <Text style={[styles.emptyText, { color: theme.muted }]}>
              {otherDays.length > 0
                ? t('today.emptyOtherDays')
                : habits.length > 0
                  ? t('today.emptyNotStarted')
                  : t('today.emptyFirst')}
            </Text>
          </View>
        ) : (
          <Sortable.Grid
            data={planned}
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
            renderItem={({ item }) => renderCard(item, (direction) => moveHabit(item.id, direction))}
          />
        )}
        {paused.length > 0 && (
          <View style={styles.paused}>
            <Text style={[styles.section, { color: theme.muted }]} accessibilityRole="header">
              {t('today.paused')}
            </Text>
            {paused.map((habit) => (
              <View key={habit.id}>{renderCard(habit)}</View>
            ))}
          </View>
        )}
        {otherDays.length > 0 && (
          <OtherHabits habits={otherDays} day={day} theme={theme} onOpen={openHistory} />
        )}
      </Animated.ScrollView>

      <Modal
        visible={adding}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => requestCloseRef.current()}
      >
        <SafeAreaProvider>
          <NewHabit
            takenNames={habits.map(habitName)}
            theme={theme}
            palette={palette}
            onSave={saveNew}
            onCancel={closeForm}
            requestCloseRef={requestCloseRef}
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
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  title: { fontSize: 34, fontWeight: '800' },
  status: { fontSize: 17, fontWeight: '700' },
  date: { fontSize: 16, marginTop: 2 },
  paused: { gap: 12, marginTop: 12 },
  section: { fontSize: 14, fontWeight: '600', marginLeft: 4 },
  empty: { alignItems: 'center', paddingTop: 64, gap: 8 },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  emptyText: { fontSize: 16, textAlign: 'center' },
});

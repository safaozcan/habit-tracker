import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  addDays,
  formatLong,
  formatMonthYear,
  isDone,
  weekdayLabels,
  weekStart,
} from '../../dates';
import { DayCircle } from '../../DayCircle';
import { DetailSheet } from '../../DetailSheet';
import { isExpected, isPaused } from '../../goals';
import { getLanguageTag, useT } from '../../i18n';
import { HabitCharts } from '../../HabitCharts';
import { HabitForm } from '../../HabitForm';
import { useHabits } from '../../HabitsContext';
import { getCardColors } from '../../habitColors';
import { NoteSheet } from '../../NoteSheet';
import { confirmUnmark, getDailyGoal, getDaySummary, getRemaining } from '../../records';
import { Segments } from '../../Segments';
import { firstDay, lastDay, monthRange } from '../../stats';
import { describeItems, getTemplate } from '../../templates';
import { habitName } from '../../habitName';

const toIndex = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;

/**
 * Bir alışkanlığın kayıtları ve grafikleri. `ay` parametresi: "2026-11".
 * `gun` ("2026-11-30") verilirse takvim o gün seçili açılır.
 * `grafik` verilirse ("ay" ya da "yil") sayfa grafiklerle açılır.
 */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { id, ay, gun, grafik } = useLocalSearchParams<{
    id: string;
    ay?: string;
    gun?: string;
    grafik?: 'ay' | 'yil';
  }>();
  const { habits, allHabits, today, theme, palette, markDay, saveDetails, saveNote, updateHabit, setPaused, deleteHabit } = useHabits();
  const habit = allHabits.find((item) => item.id === id);

  const [view, setView] = useState<'charts' | 'records'>(grafik ? 'charts' : 'records');
  const [chartMode, setChartMode] = useState<'month' | 'year'>(grafik === 'yil' ? 'year' : 'month');
  // Yıl * 12 + ay; null ise takibin son ayı
  const [month, setMonth] = useState<number | null>(ay || gun ? toIndex((ay ?? gun)!) : null);
  const [selected, setSelected] = useState<string | null>(ay ? null : (gun ?? today));
  const [formVisible, setFormVisible] = useState(false);
  const requestCloseRef = useRef(() => setFormVisible(false));
  const [noting, setNoting] = useState({ visible: false, day: today });
  const [editing, setEditing] = useState({ visible: false, day: today });

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!habit) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Text style={[styles.text, { color: theme.muted }]}>{t('history.notFound')}</Text>
        <Pressable onPress={goBack} accessibilityRole="button" hitSlop={12}>
          <Text style={[styles.text, styles.bold, { color: theme.text }]}>{t('history.goBack')}</Text>
        </Pressable>
      </View>
    );
  }

  const card = getCardColors(habit.color, palette, theme);
  const first = firstDay(habit);
  const last = lastDay(habit, today);
  const readOnly = habit.deletedOn !== undefined;
  // Takip edilen alışkanlığa eklendiği günden öncesi için de kayıt girilebilir.
  const canSelect = (day: string) => day <= last && (!readOnly || day >= first);
  const index = Math.min(month ?? toIndex(last), toIndex(last));
  const year = Math.floor(index / 12);
  const [start, end] = monthRange(year, index % 12);
  const yearly = view === 'charts' && chartMode === 'year';
  const canGoBack = yearly
    ? year > Math.floor(toIndex(first) / 12)
    : index > toIndex(first) || (view === 'records' && !readOnly);
  const canGoForward = yearly ? year < Math.floor(toIndex(last) / 12) : index < toIndex(last);

  // Takvim Pazartesi ile başlar; ayın dışında kalan hücreler boştur.
  const days: string[] = [];
  for (let day = weekStart(start); day <= end; day = addDays(day, 1)) days.push(day);

  const template = getTemplate(habit.template);
  const closeNoting = () => setNoting((current) => ({ ...current, visible: false }));
  const closeEditing = () => setEditing((current) => ({ ...current, visible: false }));

  const arrow = (direction: -1 | 1, enabled: boolean) => (
    <Pressable
      onPress={() => {
        setMonth(index + direction * (yearly ? 12 : 1));
        setSelected(null);
      }}
      disabled={!enabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled }}
      accessibilityLabel={t(
        direction < 0
          ? yearly
            ? 'history.previousYear'
            : 'history.previousMonth'
          : yearly
            ? 'history.nextYear'
            : 'history.nextMonth',
      )}
      style={[styles.round, { backgroundColor: theme.card }, !enabled && styles.disabled]}
    >
      <Ionicons
        name={direction < 0 ? 'chevron-back' : 'chevron-forward'}
        size={20}
        color={theme.text}
      />
    </Pressable>
  );

  const hasPartial = (day: string) => habit.partial?.[day] !== undefined;

  /** Yapılmamış günün durumu */
  const missedText = (day: string) => {
    if (hasPartial(day)) {
      return (day === today && getRemaining(habit, day)) || t('history.goalNotReached');
    }
    if (isPaused(habit, day)) return t('history.paused');
    if (!isExpected(habit, day)) return t('history.notPlanned');
    return day === today ? t('history.notYet') : t('daySheet.missed');
  };

  const renderRecord = (day: string) => {
    const details = habit.details?.[day];
    const done = isDone(habit.done, day);
    const goal = getDailyGoal(habit, day);
    return (
      <>
        <Text style={[styles.recordDate, { color: theme.text }]}>{formatLong(day)}</Text>
        <Text style={[styles.text, { color: theme.muted }]}>
          {done ? (getDaySummary(habit, day) ?? t('daySheet.done')) : missedText(day)}
        </Text>
        {goal && (
          <Text style={[styles.text, { color: theme.muted }]}>
            {t('card.dailyGoal', { goal })}
          </Text>
        )}
        {details &&
          describeItems(details).map((line, i) => (
            <Text key={i} style={[styles.text, { color: theme.text }]}>
              {line}
            </Text>
          ))}
        {habit.notes?.[day] && (
          <Text style={[styles.text, { color: theme.text }]}>📝 {habit.notes[day]}</Text>
        )}
      </>
    );
  };

  const button = (
    label: string,
    onPress: () => void,
    kind: 'primary' | 'normal' | 'danger' = 'normal',
  ) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        kind === 'normal' && { backgroundColor: theme.subtle },
        kind === 'primary' && [styles.wide, { backgroundColor: theme.accent }],
        kind === 'danger' && styles.wide,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          { color: { primary: theme.onAccent, normal: theme.text, danger: theme.danger }[kind] },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  const renderActions = (day: string) => {
    const done = isDone(habit.done, day);
    return (
      <View style={styles.buttons}>
        {!done && button(t('history.markDone'), () => markDay(habit.id, day, true), 'primary')}
        {!habit.skipAmount &&
          button(
            getDaySummary(habit, day) ? template.editLabel : template.addLabel,
            () => setEditing({ visible: true, day }),
          )}
        {button(t(habit.notes?.[day] ? 'history.editNote' : 'history.addNote'), () =>
          setNoting({ visible: true, day }),
        )}
        {isPaused(habit, day)
          ? button(t(day === today ? 'history.resume' : 'history.resumeFrom'), () =>
              setPaused(habit.id, day, false),
            )
          : day >= first &&
            button(t(day === today ? 'history.pause' : 'history.pauseFrom'), () =>
              setPaused(habit.id, day, true),
            )}
        {(done || hasPartial(day)) &&
          button(
            t(done ? 'history.unmark' : 'history.deleteRecord'),
            () => confirmUnmark(habit, day, theme, () => markDay(habit.id, day, false)),
            'danger',
          )}
      </View>
    );
  };

  return (
    <>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
        ]}
      >
        <View style={styles.row}>
          <Pressable
            onPress={goBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            style={[styles.round, { backgroundColor: theme.card }]}
          >
            <Ionicons name="arrow-back" size={20} color={theme.text} />
          </Pressable>
          <Text
            style={[styles.title, { color: theme.text }]}
            accessibilityRole="header"
            numberOfLines={2}
          >
            {habit.emoji} {habitName(habit)}
          </Text>
          {!readOnly && (
            <Pressable
              onPress={() => setFormVisible(true)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('history.editHabit', { name: habitName(habit) })}
              style={({ pressed }) => [
                styles.round,
                { backgroundColor: theme.card },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="pencil" size={18} color={theme.text} />
            </Pressable>
          )}
        </View>

        <Segments
          options={[
            { id: 'charts', label: t('history.charts') },
            { id: 'records', label: t('history.records') },
          ]}
          selected={view}
          theme={theme}
          onSelect={setView}
        />
        {view === 'charts' && (
          <Segments
            options={[
              { id: 'month', label: t('summary.month') },
              { id: 'year', label: t('summary.year') },
            ]}
            selected={chartMode}
            theme={theme}
            onSelect={setChartMode}
          />
        )}

        <View style={styles.row}>
          {arrow(-1, canGoBack)}
          <Text style={[styles.month, { color: theme.text }]}>
            {yearly ? year : formatMonthYear(index % 12, year)}
          </Text>
          {arrow(1, canGoForward)}
        </View>

        {view === 'charts' ? (
          <HabitCharts
            habit={habit}
            year={year}
            month={yearly ? null : index % 12}
            today={today}
            theme={theme}
            palette={palette}
          />
        ) : (
          <>
            <View style={[styles.card, styles.grid, { backgroundColor: card.theme.card }]}>
              {weekdayLabels('short').map((name) => (
                <Text
                  key={name}
                  maxFontSizeMultiplier={1.2}
                  style={[styles.cell, styles.weekday, { color: card.theme.muted }]}
                >
                  {name}
                </Text>
              ))}
              {days.map((day) => {
                if (day < start) return <View key={day} style={styles.cell} />;
                const done = isDone(habit.done, day);
                const enabled = canSelect(day);
                return (
                  <Pressable
                    key={day}
                    onPress={() => setSelected(day)}
                    disabled={!enabled}
                    accessibilityRole="button"
                    accessibilityState={{ selected: day === selected, disabled: !enabled }}
                    accessibilityLabel={t('history.dayLabel', {
                      date: formatLong(day),
                      status: (done ? t('daySheet.done') : missedText(day)).toLocaleLowerCase(
                        getLanguageTag(),
                      ),
                    })}
                    style={styles.cell}
                  >
                    <View
                      style={[
                        styles.ring,
                        day === selected && { borderColor: card.theme.text },
                        !enabled && styles.disabled,
                      ]}
                    >
                      <DayCircle habit={habit} day={day} size={34} colors={card} enabled={enabled} />
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {selected && canSelect(selected) && (
              <View style={[styles.card, { backgroundColor: theme.card }]}>
                {renderRecord(selected)}
                {isPaused(habit, selected) && (
                  <Text style={[styles.text, { color: theme.muted }]}>
                    {t('history.pausedNote')}
                  </Text>
                )}
                {!readOnly && selected < first && (
                  <Text style={[styles.text, { color: theme.muted }]}>
                    {t('history.beforeStartNote')}
                  </Text>
                )}
                {!readOnly && renderActions(selected)}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <NoteSheet
        visible={noting.visible}
        title={`${habit.emoji} ${habitName(habit)}`}
        day={noting.day}
        note={habit.notes?.[noting.day] ?? ''}
        theme={theme}
        onSave={(note) => {
          saveNote(habit.id, noting.day, note);
          closeNoting();
        }}
        onClose={closeNoting}
      />

      <DetailSheet
        visible={editing.visible}
        habit={habit}
        day={editing.day}
        theme={theme}
        onSave={(details, muscles) => {
          saveDetails(habit.id, editing.day, details, muscles);
          closeEditing();
        }}
        onClose={closeEditing}
      />

      <Modal
        visible={formVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => requestCloseRef.current()}
      >
        <SafeAreaProvider>
          <HabitForm
            habit={habit}
            hasPastDays={first < today}
            takenNames={habits.filter((item) => item.id !== id).map((item) => item.name)}
            theme={theme}
            palette={palette}
            onSave={(draft) => {
              updateHabit(habit.id, draft);
              setFormVisible(false);
            }}
            onDelete={() => {
              setFormVisible(false);
              deleteHabit(habit.id);
              goBack();
            }}
            onCancel={() => setFormVisible(false)}
            requestCloseRef={requestCloseRef}
          />
        </SafeAreaProvider>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  content: { paddingHorizontal: 20, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
  title: { flex: 1, fontSize: 24, fontWeight: '800' },
  month: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700' },
  card: { borderRadius: 20, padding: 16, gap: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 0 },
  cell: { width: '14.28%', alignItems: 'center', paddingVertical: 2 },
  weekday: { fontSize: 12, textAlign: 'center' },
  // Seçim halkası günün dışında durur; dolu günde de seçildiği anlaşılır.
  ring: { padding: 2, borderWidth: 2, borderRadius: 21, borderColor: 'transparent' },
  recordDate: { fontSize: 16, fontWeight: '700' },
  text: { fontSize: 15, lineHeight: 21 },
  bold: { fontWeight: '700' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  button: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  wide: { width: '100%', alignItems: 'center' },
  buttonText: { fontSize: 15, fontWeight: '600' },
});

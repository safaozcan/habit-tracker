import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addDays, dayNumber, formatLong, isDone, MONTHS, weekStart } from '../../dates';
import { DetailSheet } from '../../DetailSheet';
import { useHabits } from '../../HabitsContext';
import { confirmUnmark, getDaySummary } from '../../records';
import { firstDay, lastDay, monthRange } from '../../stats';
import { describeItems, getTemplate } from '../../templates';

const WEEK = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const toIndex = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1;

/** Bir alışkanlığın ay ay kayıtları. `ay` parametresi: "2026-11" */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { id, ay } = useLocalSearchParams<{ id: string; ay?: string }>();
  const { allHabits, today, theme, markDay, saveDetails } = useHabits();
  const habit = allHabits.find((item) => item.id === id);

  // Yıl * 12 + ay; null ise takibin son ayı
  const [month, setMonth] = useState<number | null>(ay ? toIndex(ay) : null);
  const [selected, setSelected] = useState<string | null>(ay ? null : today);
  const [editing, setEditing] = useState({ visible: false, day: today });

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!habit) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Text style={[styles.text, { color: theme.muted }]}>Alışkanlık bulunamadı.</Text>
        <Pressable onPress={goBack} accessibilityRole="button" hitSlop={12}>
          <Text style={[styles.text, styles.bold, { color: theme.text }]}>Geri dön</Text>
        </Pressable>
      </View>
    );
  }

  const first = firstDay(habit);
  const last = lastDay(habit, today);
  const readOnly = habit.deletedOn !== undefined;
  // Takip edilen alışkanlığa eklendiği günden öncesi için de kayıt girilebilir.
  const canSelect = (day: string) => day <= last && (!readOnly || day >= first);
  const index = Math.min(month ?? toIndex(last), toIndex(last));
  const [start, end] = monthRange(Math.floor(index / 12), index % 12);

  // Takvim Pazartesi ile başlar; ayın dışında kalan hücreler boştur.
  const days: string[] = [];
  for (let day = weekStart(start); day <= end; day = addDays(day, 1)) days.push(day);

  const records = Object.keys(habit.done)
    .filter((day) => day >= start && day <= end)
    .sort()
    .reverse();
  const { noun } = getTemplate(habit.template);
  const closeEditing = () => setEditing((current) => ({ ...current, visible: false }));

  const arrow = (direction: -1 | 1, enabled: boolean) => (
    <Pressable
      onPress={() => {
        setMonth(index + direction);
        setSelected(null);
      }}
      disabled={!enabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled }}
      accessibilityLabel={direction < 0 ? 'Önceki ay' : 'Sonraki ay'}
      style={[styles.round, { backgroundColor: theme.card }, !enabled && styles.disabled]}
    >
      <Ionicons
        name={direction < 0 ? 'chevron-back' : 'chevron-forward'}
        size={20}
        color={theme.text}
      />
    </Pressable>
  );

  const renderRecord = (day: string) => {
    const details = habit.details?.[day];
    const done = isDone(habit.done, day);
    return (
      <>
        <Text style={[styles.recordDate, { color: theme.text }]}>{formatLong(day)}</Text>
        <Text style={[styles.text, { color: theme.muted }]}>
          {done ? (getDaySummary(habit, day) ?? 'Yapıldı') : 'Yapılmadı'}
        </Text>
        {details &&
          describeItems(details).map((line, i) => (
            <Text key={i} style={[styles.text, { color: theme.text }]}>
              {line}
            </Text>
          ))}
      </>
    );
  };

  const button = (label: string, onPress: () => void, color = theme.text) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.subtle },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );

  const renderActions = (day: string) => {
    const done = isDone(habit.done, day);
    return (
      <View style={styles.buttons}>
        {!done && button('Yapıldı işaretle', () => markDay(habit.id, day, true))}
        {!habit.skipAmount &&
          button(getDaySummary(habit, day) ? `${noun}ı düzenle` : `${noun} ekle`, () =>
            setEditing({ visible: true, day }),
          )}
        {done &&
          button(
            'İşareti kaldır',
            () => confirmUnmark(habit, day, theme, () => markDay(habit.id, day, false)),
            theme.danger,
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
            accessibilityLabel="Geri"
            style={[styles.round, { backgroundColor: theme.card }]}
          >
            <Ionicons name="arrow-back" size={20} color={theme.text} />
          </Pressable>
          <Text
            style={[styles.title, { color: theme.text }]}
            accessibilityRole="header"
            numberOfLines={2}
          >
            {habit.emoji} {habit.name}
          </Text>
        </View>

        <View style={styles.row}>
          {arrow(-1, !readOnly || index > toIndex(first))}
          <Text style={[styles.month, { color: theme.text }]}>
            {`${MONTHS[index % 12]} ${Math.floor(index / 12)}`}
          </Text>
          {arrow(1, index < toIndex(last))}
        </View>

        <View style={[styles.card, styles.grid, { backgroundColor: theme.card }]}>
          {WEEK.map((name) => (
            <Text
              key={name}
              maxFontSizeMultiplier={1.2}
              style={[styles.cell, styles.weekday, { color: theme.muted }]}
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
                accessibilityLabel={`${formatLong(day)}: ${done ? 'yapıldı' : 'yapılmadı'}`}
                style={styles.cell}
              >
                <View
                  style={[
                    styles.day,
                    enabled && { backgroundColor: done ? habit.color : theme.subtle },
                    day === selected && { borderWidth: 2, borderColor: theme.text },
                    !enabled && styles.disabled,
                  ]}
                >
                  <Text
                    maxFontSizeMultiplier={1.2}
                    style={[styles.dayText, { color: done ? '#FFFFFF' : theme.muted }]}
                  >
                    {dayNumber(day)}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {selected && canSelect(selected) && (
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            {renderRecord(selected)}
            {!readOnly && selected < first && (
              <Text style={[styles.text, { color: theme.muted }]}>
                Bu güne kayıt eklersen hedefin bu tarihten itibaren hesaplanır.
              </Text>
            )}
            {!readOnly && renderActions(selected)}
          </View>
        )}

        <Text style={[styles.section, { color: theme.muted }]}>
          {records.length > 0 ? `Bu ayın kayıtları (${records.length})` : 'Bu ay kayıt yok'}
        </Text>
        {records
          .filter((day) => day !== selected)
          .map((day) => (
            <Pressable
              key={day}
              onPress={() =>
                readOnly || habit.skipAmount ? setSelected(day) : setEditing({ visible: true, day })
              }
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: theme.card },
                pressed && styles.pressed,
              ]}
            >
              {renderRecord(day)}
            </Pressable>
          ))}
      </ScrollView>

      <DetailSheet
        visible={editing.visible}
        habit={habit}
        day={editing.day}
        theme={theme}
        onSave={(details) => {
          saveDetails(habit.id, editing.day, details);
          closeEditing();
        }}
        onClose={closeEditing}
      />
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
  cell: { width: '14.28%', alignItems: 'center', paddingVertical: 4 },
  weekday: { fontSize: 12, textAlign: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: 14, fontWeight: '600' },
  recordDate: { fontSize: 16, fontWeight: '700' },
  text: { fontSize: 15, lineHeight: 21 },
  bold: { fontWeight: '700' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  button: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  buttonText: { fontSize: 15, fontWeight: '600' },
  section: { fontSize: 14, fontWeight: '600', marginTop: 8, marginLeft: 4 },
});

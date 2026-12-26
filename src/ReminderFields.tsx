import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { dayName } from './dates';
import { formatWeekdays } from './goals';
import { useT } from './i18n';
import { OneLine } from './OneLine';
import { Segments } from './Segments';
import type { DayTimes, ReminderTimes } from './storage';
import { Tap } from './Tap';
import type { Theme } from './theme';
import { TimeField } from './TimeField';

export const DEFAULT_REMINDER = '20:00';

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

type Props = {
  value: ReminderTimes;
  /** Hedefte belirli günler seçiliyse o günler */
  goalDays: number[] | null;
  theme: Theme;
  onChange: (value: ReminderTimes) => void;
};

/** Hatırlatma saati: her gün aynı ya da günlere göre ayrı ayrı */
export function ReminderFields({ value, goalDays, theme, onChange }: Props) {
  const { t } = useT();
  const byDay = typeof value !== 'string';
  // İki seçim de saklanır; aralarında gidip gelince girilen kaybolmaz.
  const [time, setTime] = useState(
    byDay ? (Object.values(value)[0] ?? DEFAULT_REMINDER) : value,
  );
  const [dayTimes, setDayTimes] = useState<DayTimes | null>(byDay ? value : null);
  // Yeni eklenen gün, en son seçilen saatle gelir.
  const [lastTime, setLastTime] = useState(time);
  const [open, setOpen] = useState<number | 'all' | null>(null);
  const toggleOpen = (row: number | 'all') => setOpen(open === row ? null : row);

  const changeDays = (next: DayTimes) => {
    setDayTimes(next);
    onChange(next);
  };
  const selectMode = (mode: 'same' | 'days') => {
    setOpen(null);
    if (mode === 'same') onChange(time);
    else changeDays(dayTimes ?? Object.fromEntries((goalDays ?? ALL_DAYS).map((i) => [i, time])));
  };
  const toggleDay = (index: number) => {
    const { [index]: removed, ...rest } = dayTimes ?? {};
    if (open === index) setOpen(null);
    changeDays(removed === undefined ? { ...rest, [index]: lastTime } : rest);
  };

  return (
    <View style={styles.fields}>
      <View style={styles.inset}>
        <Segments
          options={[
            { id: 'same', label: t('reminder.sameEveryDay') },
            { id: 'days', label: t('reminder.byDay') },
          ]}
          selected={byDay ? 'days' : 'same'}
          theme={theme}
          onSelect={selectMode}
        />
      </View>
      {byDay ? (
        <>
          <View style={[styles.inset, styles.days]}>
            {ALL_DAYS.map((index) => {
              const selected = value[index] !== undefined;
              return (
                <Tap
                  key={index}
                  onPress={() => toggleDay(index)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={t('reminder.dayLabel', { day: dayName((index + 1) % 7, 'long') })}
                  style={[
                    styles.day,
                    { backgroundColor: selected ? theme.accent : theme.subtle },
                    selected && { borderColor: theme.onAccent },
                  ]}
                >
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[styles.dayText, { color: selected ? theme.onAccent : theme.text }]}
                  >
                    {dayName((index + 1) % 7, 'short')}
                  </Text>
                </Tap>
              );
            })}
          </View>
          {ALL_DAYS.map((index) => {
            const dayTime = value[index];
            if (dayTime === undefined) return null;
            return (
              <TimeField
                key={index}
                label={dayName((index + 1) % 7, 'long')}
                value={dayTime}
                open={open === index}
                theme={theme}
                onToggle={() => toggleOpen(index)}
                onChange={(next) => {
                  setLastTime(next);
                  changeDays({ ...value, [index]: next });
                }}
              />
            );
          })}
        </>
      ) : (
        <>
          <TimeField
            label={t('reminder.time')}
            value={value}
            open={open === 'all'}
            theme={theme}
            onToggle={() => toggleOpen('all')}
            onChange={(next) => {
              setTime(next);
              setLastTime(next);
              onChange(next);
            }}
          />
          {goalDays && (
            <OneLine style={[styles.inset, styles.note, { color: theme.muted }]}>
              {t('reminder.onGoalDays', { days: formatWeekdays(goalDays) })}
            </OneLine>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 8, paddingBottom: 12 },
  inset: { marginHorizontal: 12 },
  days: { flexDirection: 'row', gap: 6, marginTop: 4 },
  // Çerçeve: bazı pastel paletlerde accent ile subtle birbirine çok yakın.
  day: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 13, fontWeight: '700' },
  note: { fontSize: 14, marginLeft: 16 },
});

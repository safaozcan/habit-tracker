import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { getLanguageTag, useT } from './i18n';
import type { Theme } from './theme';

type Props = {
  label: string;
  /** "20:00" */
  value: string;
  /** Saat çarkı satırın altında açık mı? */
  open: boolean;
  theme: Theme;
  onToggle: () => void;
  onChange: (value: string) => void;
};

/** Dokununca altında saat çarkı açılan satır. Android'de çark telefonun kendi penceresinde açılır. */
export function TimeField({ label, value, open, theme, onToggle, onChange }: Props) {
  const { t } = useT();
  const [hour, minute] = value.split(':').map(Number);
  const date = new Date(2026, 0, 1, hour, minute);
  const change = (_: unknown, next: Date) =>
    onChange([next.getHours(), next.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':'));
  const inline = Platform.OS === 'ios';

  const press = () => {
    if (inline) onToggle();
    else {
      DateTimePickerAndroid.open({
        value: date,
        mode: 'time',
        display: 'spinner',
        is24Hour: true,
        onValueChange: change,
      });
    }
  };

  return (
    <View>
      <Pressable
        onPress={press}
        accessibilityRole="button"
        accessibilityLabel={t('reminder.timeLabel', { label, time: value })}
        accessibilityState={inline ? { expanded: open } : undefined}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
        <Text style={[styles.value, { color: theme.text }]}>{value}</Text>
        <Text style={[styles.arrow, { color: theme.muted }]}>{inline && open ? '▴' : '▾'}</Text>
      </Pressable>
      {inline && open && (
        <DateTimePicker
          value={date}
          mode="time"
          display="spinner"
          locale={getLanguageTag()}
          themeVariant={theme.dark ? 'dark' : 'light'}
          textColor={theme.text}
          onValueChange={change}
          style={styles.wheel}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 16 },
  pressed: { opacity: 0.6 },
  label: { flex: 1, fontSize: 16, fontWeight: '600' },
  value: { fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  arrow: { fontSize: 14 },
  wheel: { alignSelf: 'center' },
});

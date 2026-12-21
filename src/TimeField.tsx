import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';

import type { Theme } from './theme';

type Props = {
  /** "20:00" */
  value: string;
  label: string;
  theme: Theme;
  onChange: (value: string) => void;
};

/** Telefonun kendi saat seçicisi */
export function TimeField({ value, label, theme, onChange }: Props) {
  const [hour, minute] = value.split(':').map(Number);
  const date = new Date(2026, 0, 1, hour, minute);
  const change = (_: unknown, next: Date) =>
    onChange([next.getHours(), next.getMinutes()].map((n) => String(n).padStart(2, '0')).join(':'));

  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        value={date}
        mode="time"
        display="compact"
        locale="tr-TR"
        themeVariant={theme.dark ? 'dark' : 'light'}
        accessibilityLabel={label}
        onValueChange={change}
      />
    );
  }
  return (
    <Pressable
      onPress={() =>
        DateTimePickerAndroid.open({ value: date, mode: 'time', is24Hour: true, onValueChange: change })
      }
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.button, { backgroundColor: theme.subtle }]}
    >
      <Text style={[styles.text, { color: theme.text }]}>{value}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  text: { fontSize: 16, fontWeight: '600' },
});

import { useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useT } from './i18n';
import type { Theme } from './theme';

type Props = {
  label: string;
  /** "23:30"; yazılırken yarım olabilir */
  value: string;
  theme: Theme;
  onChange: (value: string) => void;
};

/** Saat ve dakika kutuları; saat iki hane olunca dakikaya geçer. */
export function ClockInput({ label, value, theme, onChange }: Props) {
  const { t } = useT();
  const minuteRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [hour, minute = ''] = value.split(':');
  const change = (nextHour: string, nextMinute: string) =>
    onChange(nextMinute ? `${nextHour}:${nextMinute}` : nextHour);

  const shared = {
    keyboardType: 'number-pad',
    keyboardAppearance: theme.dark ? 'dark' : 'light',
    placeholderTextColor: theme.muted,
    selectTextOnFocus: true,
    style: [styles.input, { color: theme.text }],
  } as const;

  return (
    <View style={[styles.box, { backgroundColor: theme.card }]}>
      <TextInput
        {...shared}
        value={hour}
        onChangeText={(next) => {
          // Donanım klavyesinden "23:30" yazılırsa iki kutuya dağılır.
          if (next.includes(':')) onChange(next);
          else change(next, minute);
          if (next.length === 2) minuteRef.current?.focus();
        }}
        placeholder="--"
        maxLength={5}
        accessibilityLabel={t('detail.hourLabel', { label })}
      />
      <Text style={[styles.colon, { color: theme.text }]}>:</Text>
      <TextInput
        {...shared}
        ref={minuteRef}
        value={minute}
        onChangeText={(next) => change(hour, next)}
        placeholder="--"
        maxLength={2}
        accessibilityLabel={t('detail.minutesLabel', { label })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 16 },
  input: { flex: 1, minWidth: 0, fontSize: 20, fontWeight: '600', paddingVertical: 14, textAlign: 'center' },
  colon: { fontSize: 20, fontWeight: '700' },
});

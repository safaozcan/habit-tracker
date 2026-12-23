import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useT } from './i18n';
import type { Theme } from './theme';

type Props = {
  label: string;
  /** "32:06" ya da saniyesiz "32" */
  value: string;
  theme: Theme;
  onChange: (value: string) => void;
};

/** Dakika ve saniye kutuları; sayı klavyesinde iki nokta olmadığı için ayrıdır. */
export function TimeInput({ label, value, theme, onChange }: Props) {
  const { t } = useT();
  const [minutes, seconds = ''] = value.split(':');
  const change = (nextMinutes: string, nextSeconds: string) =>
    onChange(nextSeconds ? `${nextMinutes}:${nextSeconds}` : nextMinutes);

  const input = (text: string, unit: string, name: string, isMinutes: boolean) => (
    <View style={[styles.box, { backgroundColor: theme.card }]}>
      <TextInput
        value={text}
        onChangeText={(next) => {
          // Donanım klavyesinden "32:06" yazılırsa iki kutuya dağılır.
          if (next.includes(':')) onChange(next);
          else if (isMinutes) change(next, seconds);
          else change(minutes, next);
        }}
        keyboardType={isMinutes ? 'decimal-pad' : 'number-pad'}
        keyboardAppearance={theme.dark ? 'dark' : 'light'}
        placeholder={isMinutes ? '0' : '00'}
        placeholderTextColor={theme.muted}
        maxLength={isMinutes ? 7 : 2}
        selectTextOnFocus
        accessibilityLabel={name}
        style={[styles.input, { color: theme.text }]}
      />
      <Text style={[styles.unit, { color: theme.muted }]}>{unit}</Text>
    </View>
  );

  return (
    <View style={styles.row}>
      {input(minutes, t('template.run.duration.unit'), t('detail.minutesLabel', { label }), true)}
      {input(seconds, t('detail.seconds'), t('detail.secondsLabel', { label }), false)}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  box: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  input: { flex: 1, minWidth: 0, fontSize: 17, paddingVertical: 14 },
  unit: { fontSize: 16, fontWeight: '600' },
});

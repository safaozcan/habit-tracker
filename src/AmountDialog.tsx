import { type ComponentRef, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { formatAmount, parseAmount } from './amount';
import type { Habit } from './storage';
import type { Theme } from './theme';

type Props = {
  habit: Habit;
  /** O gün için daha önce girilmiş miktar; yoksa gün henüz işaretlenmemiştir. */
  amount: number | undefined;
  theme: Theme;
  onSave: (amount: number) => void;
  onClear: () => void;
  onCancel: () => void;
};

export function AmountDialog({ habit, amount, theme, onSave, onClear, onCancel }: Props) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [text, setText] = useState(amount === undefined ? '' : formatAmount(amount));

  const value = parseAmount(text);
  const save = () => {
    if (value !== null) onSave(value);
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      // Android'de klavye, pencere tam açılmadan odaklanılırsa çıkmayabiliyor.
      onShow={() => {
        setTimeout(() => input.current?.focus(), 100);
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={[styles.dialog, { backgroundColor: theme.card }]}>
          <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
            {habit.emoji} {habit.name}
          </Text>
          <Text style={[styles.question, { color: theme.muted }]}>Bugün ne kadar yaptın?</Text>

          <View style={[styles.field, { backgroundColor: theme.background }]}>
            <TextInput
              ref={input}
              value={text}
              onChangeText={setText}
              keyboardType="decimal-pad"
              keyboardAppearance={theme.dark ? 'dark' : 'light'}
              placeholder="0"
              placeholderTextColor={theme.muted}
              maxLength={10}
              selectTextOnFocus
              onSubmitEditing={save}
              accessibilityLabel={`Miktar, ${habit.unit}`}
              style={[styles.input, { color: theme.text }]}
            />
            <Text style={[styles.unit, { color: theme.muted }]}>{habit.unit}</Text>
          </View>
          {text.trim() !== '' && value === null && (
            <Text style={[styles.hint, { color: theme.danger }]}>
              Sıfırdan büyük bir sayı gir (en fazla 2 ondalık, örn. 2,5).
            </Text>
          )}

          <Pressable
            onPress={save}
            disabled={value === null}
            accessibilityRole="button"
            accessibilityState={{ disabled: value === null }}
            style={[
              styles.button,
              { backgroundColor: theme.accent },
              value === null && styles.disabled,
            ]}
          >
            <Text style={[styles.buttonText, { color: theme.onAccent }]}>
              {amount === undefined ? 'Tamamlandı' : 'Güncelle'}
            </Text>
          </Pressable>
          {amount !== undefined && (
            <Pressable onPress={onClear} accessibilityRole="button" style={styles.button}>
              <Text style={[styles.buttonText, { color: theme.danger }]}>İşareti kaldır</Text>
            </Pressable>
          )}
          <Pressable onPress={onCancel} accessibilityRole="button" style={styles.button}>
            <Text style={[styles.buttonText, { color: theme.muted }]}>Vazgeç</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
  },
  dialog: { width: '100%', maxWidth: 400, borderRadius: 24, padding: 20, paddingBottom: 8 },
  title: { fontSize: 19, fontWeight: '700' },
  question: { fontSize: 15, marginTop: 4 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginVertical: 16,
  },
  input: { flex: 1, minWidth: 0, fontSize: 28, fontWeight: '700', paddingVertical: 12 },
  unit: { fontSize: 17, fontWeight: '600' },
  hint: { fontSize: 14, marginTop: -6, marginBottom: 14 },
  button: { borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.35 },
});

import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatLong } from './dates';
import { useT } from './i18n';
import { Sheet } from './Sheet';
import { SheetHeader } from './SheetHeader';
import type { Theme } from './theme';

const MAX_LENGTH = 300;

type Props = {
  visible: boolean;
  title: string;
  day: string;
  note: string;
  theme: Theme;
  /** Boş yazı notu siler. */
  onSave: (note: string) => void;
  onClose: () => void;
};

/** Bir günün notunu yazma/düzenleme sayfası */
export function NoteSheet({ visible, ...content }: Props) {
  const { t } = useT();
  const [text, setText] = useState(content.note);
  // Her açılışta kayıtlı notla başlar.
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) setText(content.note);
  }

  const close = () => {
    if (text.trim() === content.note) {
      content.onClose();
      return;
    }
    Alert.alert(
      t('note.unsavedTitle'),
      t('note.unsavedMessage'),
      [
        { text: t('common.keepEditing'), style: 'cancel' },
        { text: t('common.discard'), style: 'destructive', onPress: content.onClose },
      ],
      { cancelable: true, userInterfaceStyle: content.theme.dark ? 'dark' : 'light' },
    );
  };

  return (
    <Sheet visible={visible} onRequestClose={close}>
      <Content {...content} text={text} onChange={setText} onClose={close} />
    </Sheet>
  );
}

type ContentProps = Omit<Props, 'visible' | 'note'> & {
  text: string;
  onChange: (text: string) => void;
};

function Content({ title, day, theme, text, onChange, onSave, onClose }: ContentProps) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <SheetHeader
        title={title}
        note={formatLong(day)}
        theme={theme}
        left={{ label: t('common.cancel'), onPress: onClose }}
        right={{ label: t('common.save'), onPress: () => onSave(text) }}
      />
      <TextInput
        value={text}
        onChangeText={onChange}
        placeholder={t('note.placeholder')}
        placeholderTextColor={theme.muted}
        accessibilityLabel={t('note.label')}
        autoFocus
        multiline
        maxLength={MAX_LENGTH}
        keyboardAppearance={theme.dark ? 'dark' : 'light'}
        style={[styles.input, { backgroundColor: theme.card, color: theme.text }]}
      />
      <Text style={[styles.count, { color: theme.muted }]}>
        {text.length}/{MAX_LENGTH}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  input: {
    marginHorizontal: 20,
    marginTop: 12,
    minHeight: 140,
    maxHeight: 260,
    borderRadius: 16,
    padding: 16,
    fontSize: 17,
    textAlignVertical: 'top',
  },
  count: { fontSize: 13, textAlign: 'right', marginTop: 8, marginHorizontal: 24 },
});

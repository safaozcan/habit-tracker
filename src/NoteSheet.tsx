import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatLong } from './dates';
import { useT } from './i18n';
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
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <SafeAreaProvider>
        <Content {...content} text={text} onChange={setText} onClose={close} />
      </SafeAreaProvider>
    </Modal>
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
      <View style={styles.header}>
        <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" style={styles.side}>
          <Text style={[styles.headerButton, { color: theme.muted }]}>{t('common.cancel')}</Text>
        </Pressable>
        <View style={styles.headerTexts}>
          <Text
            style={[styles.title, { color: theme.text }]}
            accessibilityRole="header"
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text style={[styles.date, { color: theme.muted }]}>{formatLong(day)}</Text>
        </View>
        <Pressable
          onPress={() => onSave(text)}
          hitSlop={12}
          accessibilityRole="button"
          style={[styles.side, styles.right]}
        >
          <Text style={[styles.headerButton, styles.bold, { color: theme.text }]}>
            {t('common.save')}
          </Text>
        </Pressable>
      </View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  side: { minWidth: 64 },
  right: { alignItems: 'flex-end' },
  headerTexts: { flex: 1, alignItems: 'center' },
  headerButton: { fontSize: 16 },
  bold: { fontWeight: '700' },
  title: { fontSize: 17, fontWeight: '700' },
  date: { fontSize: 14 },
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

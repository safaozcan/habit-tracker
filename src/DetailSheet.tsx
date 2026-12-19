import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatAmount } from './amount';
import { formatLong } from './dates';
import { OptionPicker } from './OptionPicker';
import type { Habit } from './storage';
import {
  getLastList,
  getRecentTexts,
  getTemplate,
  getTotal,
  getUsedItems,
  isNumberValid,
  parseDraft,
  toDraft,
  toDraftItem,
  type Details,
  type Draft,
  type DraftItem,
  type Field,
  type ListField,
} from './templates';
import type { Theme } from './theme';

type Props = {
  visible: boolean;
  habit: Habit | undefined;
  day: string;
  theme: Theme;
  onSave: (details: Details) => void;
  onClose: () => void;
};

/** Bir günün detaylarını alışkanlığın şablonuna göre girme/düzenleme sayfası */
export function DetailSheet({ visible, habit, day, theme, onSave, onClose }: Props) {
  // Android geri tuşu da kaydedilmemiş değişikliği sorsun diye içerikteki kapatma kullanılır.
  const requestClose = useRef(onClose);
  // Önceki sayfa kapanma animasyonundayken yenisi açılırsa içerik ona ait kalmasın diye
  // her açılışta form baştan kurulur.
  const [session, setSession] = useState({ visible, count: 0 });
  if (session.visible !== visible) {
    setSession({ visible, count: session.count + (visible ? 1 : 0) });
  }

  return (
    <Modal
      visible={visible && habit !== undefined}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => requestClose.current()}
    >
      <SafeAreaProvider>
        {habit && (
          <Content
            key={session.count}
            habit={habit}
            day={day}
            theme={theme}
            onSave={onSave}
            onClose={onClose}
            requestClose={requestClose}
          />
        )}
      </SafeAreaProvider>
    </Modal>
  );
}

type ContentProps = Omit<Props, 'visible' | 'habit'> & {
  habit: Habit;
  requestClose: { current: () => void };
};

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

function Content({ habit, day, theme, onSave, onClose, requestClose }: ContentProps) {
  const insets = useSafeAreaInsets();
  const saved = habit.details?.[day];
  const template = getTemplate(saved?.template ?? habit.template);
  const [draft, setDraft] = useState<Draft>(() =>
    toDraft(template, saved?.values, habit.done[day] ?? 0),
  );
  const [initial] = useState(() => JSON.stringify(draft));
  // Adı seçilen öğe: yeni öğede itemId yoktur.
  const [picking, setPicking] = useState<{ field: ListField; itemId?: string } | null>(null);

  const values = parseDraft(template, draft);
  const unit = template.fixedUnit ? template.unit : habit.unit;

  const close = () => {
    if (picking) {
      setPicking(null);
      return;
    }
    if (JSON.stringify(draft) === initial) {
      onClose();
      return;
    }
    Alert.alert(
      'Değişiklikler kaydedilmedi',
      'Kaydetmeden çıkarsan girdiklerin kaybolur.',
      [
        { text: 'Düzenlemeye dön', style: 'cancel' },
        { text: 'Kaydetmeden çık', style: 'destructive', onPress: onClose },
      ],
      { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
    );
  };
  requestClose.current = close;

  const setText = (key: string, text: string) =>
    setDraft((current) => ({ ...current, [key]: text }));
  const changeItems = (key: string, change: (items: DraftItem[]) => DraftItem[]) =>
    setDraft((current) => ({ ...current, [key]: change(current[key] as DraftItem[]) }));
  const setItemText = (key: string, itemId: string, subKey: string, text: string) =>
    changeItems(key, (items) =>
      items.map((item) =>
        item.id === itemId ? { ...item, texts: { ...item.texts, [subKey]: text } } : item,
      ),
    );

  if (picking) {
    const { field, itemId } = picking;
    const used = getUsedItems(habit.details, template, field, day);
    return (
      <OptionPicker
        title={`${capitalize(field.itemLabel)} seç`}
        used={[...used.keys()]}
        options={field.options}
        theme={theme}
        onCancel={() => setPicking(null)}
        onSelect={(name) => {
          if (itemId) setItemText(field.key, itemId, field.nameKey, name);
          else {
            // Daha önce yapıldıysa son değerleriyle gelir.
            const item = toDraftItem(used.get(name) ?? { [field.nameKey]: name });
            changeItems(field.key, (items) => [...items, item]);
          }
          setPicking(null);
        }}
      />
    );
  }

  const inputStyle = [styles.input, { color: theme.text }];
  const keyboardAppearance = theme.dark ? 'dark' : 'light';

  const renderField = (field: Field) => {
    if (field.kind === 'number') {
      const text = draft[field.key] as string;
      return (
        <View key={field.key}>
          <Text style={[styles.label, { color: theme.muted }]}>{field.label}</Text>
          <View style={[styles.box, { backgroundColor: theme.card }]}>
            <TextInput
              value={text}
              onChangeText={(next) => setText(field.key, next)}
              keyboardType={field.integer ? 'number-pad' : 'decimal-pad'}
              keyboardAppearance={keyboardAppearance}
              placeholder="0"
              placeholderTextColor={theme.muted}
              maxLength={10}
              selectTextOnFocus
              accessibilityLabel={`${field.label}, ${field.unit ?? unit}`}
              style={inputStyle}
            />
            <Text style={[styles.unit, { color: theme.muted }]}>{field.unit ?? unit}</Text>
          </View>
          {!isNumberValid(field, text, false) && (
            <Text style={[styles.hint, { color: theme.danger }]}>
              Geçerli bir sayı gir (en fazla 2 ondalık, örn. 2,5).
            </Text>
          )}
        </View>
      );
    }

    if (field.kind === 'text') {
      const recent = getRecentTexts(habit.details, template, field.key, day);
      return (
        <View key={field.key}>
          <Text style={[styles.label, { color: theme.muted }]}>{field.label}</Text>
          <View style={[styles.box, { backgroundColor: theme.card }]}>
            <TextInput
              value={draft[field.key] as string}
              onChangeText={(next) => setText(field.key, next)}
              keyboardAppearance={keyboardAppearance}
              placeholder={field.placeholder}
              placeholderTextColor={theme.muted}
              maxLength={80}
              returnKeyType="done"
              accessibilityLabel={field.label}
              style={inputStyle}
            />
          </View>
          {recent.length > 0 && (
            <View style={styles.chips}>
              {recent.map((text) => (
                <Pressable
                  key={text}
                  onPress={() => setText(field.key, text)}
                  accessibilityRole="button"
                  style={[styles.chip, { backgroundColor: theme.subtle }]}
                >
                  <Text style={[styles.chipText, { color: theme.text }]} numberOfLines={1}>
                    {text}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      );
    }

    const items = draft[field.key] as DraftItem[];
    const names = items.map((item) => item.texts[field.nameKey]);
    const last = getLastList(habit.details, template, field, day);
    // Zaten eklenmiş hareketler ikinci kez kopyalanmaz.
    const copyable = last?.items.filter((item) => !names.includes(String(item[field.nameKey])));
    const total = values ? getTotal(template, values) : 0;

    return (
      <View key={field.key} style={styles.items}>
        {last && copyable && copyable.length > 0 && (
          <Pressable
            onPress={() =>
              changeItems(field.key, (current) => [...current, ...copyable.map(toDraftItem)])
            }
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.copy,
              { borderColor: theme.muted },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="copy-outline" size={18} color={theme.text} />
            <View style={styles.copyTexts}>
              <Text style={[styles.copyTitle, { color: theme.text }]}>{field.copyLabel}</Text>
              <Text style={[styles.note, { color: theme.muted }]}>
                {formatLong(last.day)} · {copyable.length} {field.itemLabel}
              </Text>
            </View>
          </Pressable>
        )}

        {items.map((item) => {
          const name = item.texts[field.nameKey];
          const invalid = field.fields
            .filter((sub) => !isNumberValid(sub, item.texts[sub.key] ?? '', !sub.optional))
            .map((sub) => sub.label);
          return (
            <View key={item.id} style={[styles.item, { backgroundColor: theme.card }]}>
              <View style={styles.itemHeader}>
                <Pressable
                  onPress={() => setPicking({ field, itemId: item.id })}
                  accessibilityRole="button"
                  accessibilityLabel={`${name}, değiştir`}
                  style={styles.itemName}
                >
                  <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={2}>
                    {name}
                  </Text>
                  <Ionicons name="pencil" size={14} color={theme.muted} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    changeItems(field.key, (current) => current.filter(({ id }) => id !== item.id))
                  }
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={`${name}, sil`}
                >
                  <Ionicons name="trash-outline" size={20} color={theme.danger} />
                </Pressable>
              </View>
              <View style={styles.itemFields}>
                {field.fields.map((sub) => (
                  <View key={sub.key} style={styles.itemField}>
                    <Text style={[styles.itemLabel, { color: theme.muted }]} numberOfLines={1}>
                      {sub.label}
                    </Text>
                    <TextInput
                      value={item.texts[sub.key] ?? ''}
                      onChangeText={(text) => setItemText(field.key, item.id, sub.key, text)}
                      keyboardType={sub.integer ? 'number-pad' : 'decimal-pad'}
                      keyboardAppearance={keyboardAppearance}
                      placeholder={sub.optional ? '–' : '0'}
                      placeholderTextColor={theme.muted}
                      maxLength={7}
                      selectTextOnFocus
                      accessibilityLabel={`${name}, ${sub.label}`}
                      style={[
                        styles.itemInput,
                        { backgroundColor: theme.background, color: theme.text },
                      ]}
                    />
                  </View>
                ))}
              </View>
              {invalid.length > 0 && (
                <Text style={[styles.note, { color: theme.muted }]}>
                  Geçerli bir sayı gir: {invalid.join(', ')}
                </Text>
              )}
            </View>
          );
        })}

        <Pressable
          onPress={() => setPicking({ field })}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.add,
            { backgroundColor: theme.accent },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.addText, { color: theme.onAccent }]}>
            {`+ ${capitalize(field.itemLabel)} ekle`}
          </Text>
        </Pressable>

        {total > 0 && (
          <Text style={[styles.total, { color: theme.text }]}>
            {`Toplam ${formatAmount(total)} ${unit}`}
          </Text>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'android' ? 'height' : undefined}
      style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" style={styles.side}>
          <Text style={[styles.headerButton, { color: theme.muted }]}>Vazgeç</Text>
        </Pressable>
        <View style={styles.headerTexts}>
          <Text
            style={[styles.title, { color: theme.text }]}
            accessibilityRole="header"
            numberOfLines={1}
          >
            {habit.emoji} {habit.name}
          </Text>
          <Text style={[styles.note, { color: theme.muted }]}>{formatLong(day)}</Text>
        </View>
        <Pressable
          onPress={() => values && onSave({ template: template.id, values })}
          disabled={!values}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityState={{ disabled: !values }}
          style={[styles.side, styles.right, !values && styles.disabled]}
        >
          <Text style={[styles.headerButton, styles.bold, { color: theme.text }]}>Kaydet</Text>
        </Pressable>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      >
        {template.fields.map(renderField)}
      </ScrollView>
    </KeyboardAvoidingView>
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
  title: { fontSize: 17, fontWeight: '700' },
  bold: { fontWeight: '700' },
  disabled: { opacity: 0.35 },
  pressed: { opacity: 0.6 },
  content: { paddingHorizontal: 20 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 20, marginBottom: 8, marginLeft: 4 },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    paddingHorizontal: 16,
  },
  input: { flex: 1, minWidth: 0, fontSize: 17, paddingVertical: 14 },
  unit: { fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 14, marginTop: 6, marginLeft: 4 },
  note: { fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '100%' },
  chipText: { fontSize: 15, fontWeight: '600' },
  items: { gap: 12, marginTop: 12 },
  copy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 14,
  },
  copyTexts: { flex: 1, gap: 2 },
  copyTitle: { fontSize: 16, fontWeight: '600' },
  item: { borderRadius: 16, padding: 16, gap: 12 },
  itemHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemName: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemTitle: { flexShrink: 1, fontSize: 17, fontWeight: '600' },
  itemFields: { flexDirection: 'row', gap: 10 },
  itemField: { flex: 1, gap: 4 },
  itemLabel: { fontSize: 13, textAlign: 'center' },
  itemInput: {
    borderRadius: 12,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    minWidth: 0,
  },
  add: { borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  addText: { fontSize: 16, fontWeight: '700' },
  total: { fontSize: 16, fontWeight: '700', textAlign: 'center', marginTop: 4 },
});

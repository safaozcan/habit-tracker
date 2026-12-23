import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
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
import { useT } from './i18n';
import { CopyDayPicker } from './CopyDayPicker';
import { ClockInput } from './ClockInput';
import { formatDuration } from './duration';
import { ItemCard } from './ItemCard';
import { useKeyboardScroll } from './keyboardScroll';
import { muscleOf, type CustomMuscles } from './muscles';
import { OptionPicker } from './OptionPicker';
import { getAmount } from './records';
import { RatingInput } from './RatingInput';
import { TimeInput } from './TimeInput';
import type { Habit } from './storage';
import {
  getCopyDays,
  getDayRatio,
  getFields,
  getLastList,
  getRecentTexts,
  getTemplate,
  getTotal,
  getUsedItems,
  isCalculated,
  isPrimary,
  parseClock,
  isNumberValid,
  parseDraft,
  toDraft,
  toDraftItem,
  type Details,
  type Draft,
  type DraftItem,
  type Field,
  type Item,
  type ListField,
} from './templates';
import type { Theme } from './theme';
import { fold, unitLabel } from './units';
import { habitName } from './habitName';

type Props = {
  visible: boolean;
  habit: Habit | undefined;
  day: string;
  theme: Theme;
  /** @param muscles Bu açılışta kas grubu seçilen hareketler */
  onSave: (details: Details, muscles?: CustomMuscles) => void;
  onClose: () => void;
};

/** Bir günün detaylarını alışkanlığın şablonuna göre girme/düzenleme sayfası */
export function DetailSheet({ visible, habit, day, theme, onSave, onClose }: Props) {
  // Android geri tuşu da kaydedilmemiş değişikliği sorsun diye içerikteki kapatma kullanılır.
  const requestCloseRef = useRef(onClose);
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
      onRequestClose={() => requestCloseRef.current()}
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
            requestCloseRef={requestCloseRef}
          />
        )}
      </SafeAreaProvider>
    </Modal>
  );
}

/** Sayfa açıldığında alanda yazan metin; seçim değişse de seçenek olarak kalır. */
const initialText = (initial: string, key: string) => (JSON.parse(initial) as Record<string, string>)[key];

type ContentProps = Omit<Props, 'visible' | 'habit'> & {
  habit: Habit;
  requestCloseRef: { current: () => void };
};

function Content({ habit, day, theme, onSave, onClose, requestCloseRef }: ContentProps) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { sheetProps, scrollProps } = useKeyboardScroll();
  const saved = habit.details?.[day];
  const template = getTemplate(saved?.template ?? habit.template);
  const [draft, setDraft] = useState<Draft>(() =>
    toDraft(template, saved?.values, getAmount(habit, day), habit.unit),
  );
  const [initial] = useState(() => JSON.stringify(draft));
  // Adı seçilen öğe: yeni öğede itemId yoktur.
  const [picking, setPicking] = useState<{ field: ListField; itemId?: string } | null>(null);
  const [copying, setCopying] = useState<ListField | null>(null);
  const [muscles, setMuscles] = useState<CustomMuscles>({});
  // Hazır seçeneği olan metin alanında kendi metnini yazan alan
  const [typing, setTyping] = useState<string | null>(null);

  const values = parseDraft(template, draft);
  const unit = (template.fixedUnit ? template.unit : habit.unit) ?? '';

  const close = () => {
    if (picking) {
      setPicking(null);
      return;
    }
    if (copying) {
      setCopying(null);
      return;
    }
    if (JSON.stringify(draft) === initial && Object.keys(muscles).length === 0) {
      onClose();
      return;
    }
    Alert.alert(
      t('detail.unsavedTitle'),
      t('detail.unsavedMessage'),
      [
        { text: t('common.keepEditing'), style: 'cancel' },
        { text: t('common.discard'), style: 'destructive', onPress: onClose },
      ],
      { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
    );
  };
  useEffect(() => {
    requestCloseRef.current = close;
  });

  const setText = (key: string, text: string) =>
    setDraft((current) => ({ ...current, [key]: text }));
  const changeItems = (key: string, change: (items: DraftItem[]) => DraftItem[]) =>
    setDraft((current) => ({ ...current, [key]: change(current[key] as DraftItem[]) }));
  const changeItem = (key: string, itemId: string, change: (item: DraftItem) => DraftItem) =>
    changeItems(key, (items) => items.map((item) => (item.id === itemId ? change(item) : item)));

  const ratio = values && getDayRatio(template, values, unit);

  /** Zaten ekli hareketler ikinci kez eklenmez; tür yalnızca boşsa dolar. */
  const copyDay = (field: ListField, items: Item[], type: string | undefined) =>
    setDraft((current) => {
      const own = current[field.key] as DraftItem[];
      const names = own.map(({ name }) => name);
      const added = items.filter(({ name }) => !names.includes(name));
      return {
        ...current,
        ...(type && current.type === '' && { type }),
        [field.key]: [...own, ...added.map((item) => toDraftItem(field, item))],
      };
    });

  if (copying) {
    return (
      <CopyDayPicker
        field={copying}
        days={getCopyDays(habit.details, template, copying, day)}
        taken={(draft[copying.key] as DraftItem[]).map(({ name }) => name)}
        theme={theme}
        onCancel={() => setCopying(null)}
        onSelect={({ items, type }) => {
          copyDay(copying, items, type);
          setCopying(null);
        }}
      />
    );
  }

  if (picking) {
    const { field, itemId } = picking;
    const used = getUsedItems(habit.details, template, field, day);
    return (
      <OptionPicker
        title={t('detail.pickItem', { item: field.itemLabel })}
        used={[...used.keys()]}
        options={field.options}
        theme={theme}
        onCancel={() => setPicking(null)}
        onSelect={(name) => {
          if (itemId) changeItem(field.key, itemId, (item) => ({ ...item, name }));
          else {
            // Daha önce yapıldıysa son değerleriyle gelir.
            const item = toDraftItem(field, used.get(name) ?? { name });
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
    if (field.kind === 'clock') {
      const text = draft[field.key] as string;
      return (
        <View key={field.key}>
          <Text style={[styles.label, { color: theme.muted }]}>
            {t('detail.optional', { label: field.label })}
          </Text>
          <ClockInput
            label={field.label}
            value={text}
            theme={theme}
            onChange={(next) => setText(field.key, next)}
          />
          {parseClock(text) === null && (
            <Text style={[styles.hint, { color: theme.danger }]}>{t('detail.invalidClock')}</Text>
          )}
        </View>
      );
    }

    if (field.kind === 'number' && isCalculated(field, draft)) {
      return (
        <View
          key={field.key}
          accessible
          style={[styles.calculated, { backgroundColor: theme.subtle }]}
        >
          <Text style={[styles.note, { color: theme.muted }]}>{field.label}</Text>
          <Text style={[styles.title, { color: theme.text }]}>
            {formatDuration(Number(values?.[field.key] ?? 0) * 60)}
          </Text>
        </View>
      );
    }

    if (field.kind === 'number') {
      const text = draft[field.key] as string;
      const optional = field.primaryUnit && !isPrimary(template, field, unit);
      const label = optional ? t('detail.optional', { label: field.label }) : field.label;
      if (field.time) {
        return (
          <View key={field.key}>
            <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
            <TimeInput
              label={field.label}
              value={text}
              theme={theme}
              onChange={(next) => setText(field.key, next)}
            />
            {!isNumberValid(field, text, false) && (
              <Text style={[styles.hint, { color: theme.danger }]}>{t('detail.invalidTime')}</Text>
            )}
          </View>
        );
      }
      return (
        <View key={field.key}>
          <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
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
              accessibilityLabel={`${field.label}, ${unitLabel(field.unit ?? unit)}`}
              style={inputStyle}
            />
            <Text style={[styles.unit, { color: theme.muted }]}>{unitLabel(field.unit ?? unit)}</Text>
          </View>
          {!isNumberValid(field, text, false) && (
            <Text style={[styles.hint, { color: theme.danger }]}>
              {t('detail.invalidNumber')}
            </Text>
          )}
        </View>
      );
    }

    if (field.kind === 'rating') {
      return (
        <View key={field.key}>
          <Text style={[styles.label, { color: theme.muted }]}>
            {t('detail.optional', { label: field.label })}
          </Text>
          <RatingInput
            label={field.label}
            value={Number(draft[field.key])}
            theme={theme}
            onChange={(next) => setText(field.key, next ? String(next) : '')}
          />
        </View>
      );
    }

    if (field.kind === 'text' && field.options) {
      const text = draft[field.key] as string;
      const used = getRecentTexts(habit.details, template, field.key, day, 10);
      const saved = initialText(initial, field.key);
      const options = [...new Set([...field.options, ...used, ...(saved ? [saved] : [])])];
      const writing = typing === field.key || (text !== '' && !options.includes(text));
      const chip = (label: string, selected: boolean, onPress: () => void) => (
        <Pressable
          key={label}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          style={[styles.chip, { backgroundColor: selected ? theme.accent : theme.subtle }]}
        >
          <Text
            style={[styles.chipText, { color: selected ? theme.onAccent : theme.text }]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </Pressable>
      );
      return (
        <View key={field.key}>
          <Text style={[styles.label, { color: theme.muted }]}>{field.label}</Text>
          <View style={[styles.chips, styles.choices]}>
            {options.map((option) =>
              chip(option, !writing && option === text, () => {
                setTyping(null);
                setText(field.key, !writing && option === text ? '' : option);
              }),
            )}
            {chip(t('detail.newOption'), writing, () => {
              setTyping(writing ? null : field.key);
              setText(field.key, '');
            })}
          </View>
          {writing && (
            <View style={[styles.box, styles.typing, { backgroundColor: theme.card }]}>
              <TextInput
                value={text}
                onChangeText={(next) => setText(field.key, next)}
                autoFocus
                keyboardAppearance={keyboardAppearance}
                placeholder={field.placeholder}
                placeholderTextColor={theme.muted}
                maxLength={30}
                returnKeyType="done"
                accessibilityLabel={field.label}
                style={inputStyle}
              />
            </View>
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
    const names = items.map((item) => item.name);
    const last = getLastList(habit.details, template, field, day);
    // Zaten eklenmiş hareketler ikinci kez kopyalanmaz.
    const copyable = last?.items.filter((item) => !names.includes(item.name));
    const total = values ? getTotal(template, values, unit) : 0;
    const canCopyOther = getCopyDays(habit.details, template, field, day).length > 0;
    const lastType = last && habit.details?.[last.day]?.values.type;

    return (
      <View key={field.key} style={styles.items}>
        {last && copyable && copyable.length > 0 && (
          <Pressable
            onPress={() =>
              copyDay(field, copyable, typeof lastType === 'string' ? lastType : undefined)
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
                {formatLong(last.day)} · {field.itemCount(copyable.length)}
              </Text>
            </View>
          </Pressable>
        )}

        {canCopyOther && (
          <Pressable
            onPress={() => setCopying(field)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.copy,
              { borderColor: theme.muted },
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="calendar-outline" size={18} color={theme.text} />
            <View style={styles.copyTexts}>
              <Text style={[styles.copyTitle, { color: theme.text }]}>{t('detail.copyOther')}</Text>
              <Text style={[styles.note, { color: theme.muted }]}>{t('detail.copyOtherHint')}</Text>
            </View>
          </Pressable>
        )}

        {items.map((item) => (
          <ItemCard
            key={item.id}
            field={field}
            item={item}
            theme={theme}
            muscle={muscleOf(item.name, { ...habit.muscles, ...muscles })}
            onMuscle={(muscle) =>
              setMuscles((current) => ({ ...current, [fold(item.name)]: muscle }))
            }
            onChange={(next) => changeItem(field.key, item.id, () => next)}
            onRename={() => setPicking({ field, itemId: item.id })}
            onDelete={() =>
              changeItems(field.key, (current) => current.filter(({ id }) => id !== item.id))
            }
          />
        ))}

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
            {t('detail.addItem', { item: field.itemLabel })}
          </Text>
        </Pressable>

        {total > 0 && (
          <Text style={[styles.total, { color: theme.text }]}>
            {t('detail.total', { amount: `${formatAmount(total)} ${unitLabel(unit, total)}` })}
          </Text>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      {...sheetProps}
      behavior={Platform.OS === 'android' ? 'height' : undefined}
      style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <Pressable onPress={close} hitSlop={12} accessibilityRole="button" style={styles.side}>
          <Text style={[styles.headerButton, { color: theme.muted }]}>
            {t('common.cancel')}
          </Text>
        </Pressable>
        <View style={styles.headerTexts}>
          <Text
            style={[styles.title, { color: theme.text }]}
            accessibilityRole="header"
            numberOfLines={1}
          >
            {habit.emoji} {habitName(habit)}
          </Text>
          <Text style={[styles.note, { color: theme.muted }]}>{formatLong(day)}</Text>
        </View>
        <Pressable
          onPress={() => values && onSave(
              { template: template.id, values },
              Object.keys(muscles).length > 0 ? muscles : undefined,
            )}
          disabled={!values}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityState={{ disabled: !values }}
          style={[styles.side, styles.right, !values && styles.disabled]}
        >
          <Text style={[styles.headerButton, styles.bold, { color: theme.text }]}>
            {t('common.save')}
          </Text>
        </Pressable>
      </View>
      <ScrollView
        {...scrollProps}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      >
        {template.id === 'sleep' && (
          <Text style={[styles.note, styles.top, { color: theme.muted }]}>{t('sleep.nightNote')}</Text>
        )}
        {getFields(template, unit).map(renderField)}
        {ratio && (
          <View accessible style={[styles.calculated, { backgroundColor: theme.subtle }]}>
            <Text style={[styles.note, { color: theme.muted }]}>{t('detail.calculated')}</Text>
            <Text style={[styles.title, { color: theme.text }]}>{ratio}</Text>
          </View>
        )}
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
  top: { marginTop: 8, marginLeft: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '100%' },
  choices: { marginTop: 0 },
  typing: { marginTop: 8 },
  chipText: { fontSize: 15, fontWeight: '600' },
  calculated: { borderRadius: 16, padding: 16, gap: 2, marginTop: 20 },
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
  add: { borderRadius: 16, paddingVertical: 14, alignItems: 'center' },
  addText: { fontSize: 16, fontWeight: '700' },
  total: { fontSize: 16, fontWeight: '700', textAlign: 'center', marginTop: 4 },
});

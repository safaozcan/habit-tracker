import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import {
  Alert,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatAmount, parseAmount } from './amount';
import { dayName } from './dates';
import { isSameGoal, toGoal } from './goals';
import { colorName, getCardColors, getHabitColors, readableOn, resolveHabitColor } from './habitColors';
import { requestReminderPermission } from './notifications';
import type { Palette } from './palettes';
import { habitName, resolvePresetId } from './habitName';
import { isSameName } from './presets';
import { getAmountKey, getDefaultStep } from './quickAdd';
import { DEFAULT_REMINDER, ReminderFields } from './ReminderFields';
import { Segments } from './Segments';
import type { Habit, HabitDraft } from './storage';
import { getRelevantTemplates, getTemplate } from './templates';
import { HABIT_EMOJIS, type Theme } from './theme';
import { Toggle } from './Toggle';
import { useT } from './i18n';
import { UNIT_IDS, isPickerUnit, normalizeUnit, unitId, unitLabel } from './units';

type Props = {
  /** Boşsa yeni alışkanlık ekleniyor demektir. */
  habit: Habit | null;
  /** Düzenlenen alışkanlığın bugünden önce takip edilen günü var mı? */
  hasPastDays?: boolean;
  /** Yeni alışkanlıkta alanların ilk değerleri */
  initial?: Partial<HabitDraft>;
  /** Takibi süren diğer alışkanlıkların isimleri; aynısı verilemez. */
  takenNames: string[];
  theme: Theme;
  palette: Palette;
  onSave: (draft: HabitDraft) => void;
  onDelete?: () => void;
  onCancel: () => void;
  /** Android geri tuşu da kaydedilmemiş değişikliği sorsun diye formun kapatması buraya yazılır. */
  requestCloseRef: { current: () => void };
};

export function HabitForm({
  habit,
  hasPastDays = false,
  initial = habit ?? {},
  takenNames,
  theme,
  palette,
  onSave,
  onDelete,
  onCancel,
  requestCloseRef,
}: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(
    // Hazır alışkanlığın adı, etkin dildeki karşılığıyla dolar.
    habitName({ name: initial.name ?? '', presetId: initial.presetId }),
  );
  const [emoji, setEmoji] = useState(initial.emoji ?? HABIT_EMOJIS[0]);
  // Hazır alışkanlığın emojisi listede yoksa başa eklenir; seçim değişse de listede kalır.
  const [emojis] = useState(HABIT_EMOJIS.includes(emoji) ? HABIT_EMOJIS : [emoji, ...HABIT_EMOJIS]);
  const colors = getHabitColors(palette);
  const [color, setColor] = useState(
    initial.color ? resolveHabitColor(initial.color, palette) : colors[0].hex,
  );
  const { mark, badge } = getCardColors(color, palette, theme);

  const [choosingLook, setChoosingLook] = useState(false);

  const initialUnit = initial.unit ?? '';
  const [customUnit, setCustomUnit] = useState(initialUnit !== '' && !isPickerUnit(initialUnit));
  // Seçicide düğmesi olmayan bilinen birim, metin alanında etkin dildeki adıyla görünür.
  const [unit, setUnit] = useState(customUnit ? unitLabel(initialUnit, 1) : initialUnit);
  // Birim seçiliyse tek satırda durur; seçilmediyse liste açık gelir.
  const [choosingUnit, setChoosingUnit] = useState(unit === '');
  const [skipAmount, setSkipAmount] = useState(initial.skipAmount ?? false);
  const [template, setTemplate] = useState(initial.template ?? 'amount');
  const { fixedUnit, units } = getTemplate(template);
  const templates = getRelevantTemplates(name, template);
  const [weeklyTarget, setWeeklyTarget] = useState(initial.weeklyTarget ?? 7);
  // İki seçim de saklanır; türler arasında gidip gelince girilen kaybolmaz.
  const [goalMode, setGoalMode] = useState<'count' | 'days'>(initial.weekdays ? 'days' : 'count');
  const [weekdays, setWeekdays] = useState<number[]>(initial.weekdays ?? []);
  const goal = toGoal(goalMode === 'days' ? weekdays : null, weeklyTarget);
  const [dailyTarget, setDailyTarget] = useState(
    initial.dailyTarget ? formatAmount(initial.dailyTarget) : '',
  );
  // null: seçilmedi, birime göre belirlenir. Boş yazı: düğme gösterilmez.
  const [quickAdd, setQuickAdd] = useState<string | null>(
    initial.quickAdd === undefined ? null : initial.quickAdd ? formatAmount(initial.quickAdd) : '',
  );
  const defaultStep = getDefaultStep(unit.trim());
  const quickAddText = quickAdd ?? (defaultStep ? formatAmount(defaultStep) : '');
  const [savingsGoal, setSavingsGoal] = useState(
    initial.savingsGoal ? formatAmount(initial.savingsGoal) : '',
  );
  const [reminder, setReminder] = useState(initial.reminder);
  // Yalnızca kaydedilecek değerler; açılıp kapanan bölümler değişiklik sayılmaz.
  const entered = JSON.stringify([
    name.trim(),
    emoji,
    color,
    unit.trim(),
    skipAmount,
    template,
    weeklyTarget,
    goalMode,
    weekdays,
    dailyTarget,
    quickAdd,
    savingsGoal,
    reminder,
  ]);
  const [initiallyEntered] = useState(entered);
  const parsedDailyTarget = parseAmount(dailyTarget);
  // Günlük hedef yoksa kartta "+" çıkmaz, eklenecek miktar da sorulmaz.
  const showsQuickAdd = !skipAmount && !!parsedDailyTarget && getAmountKey(template, unit) !== null;
  const quickAddInvalid =
    showsQuickAdd && quickAddText.trim() !== '' && parseAmount(quickAddText) === null;
  // Alan görünmüyorsa içindeki yazı kaydetmeyi engellemesin.
  const dailyTargetInvalid =
    !skipAmount && dailyTarget.trim() !== '' && parsedDailyTarget === null;

  const showsSavingsGoal = !skipAmount && template === 'savings';
  const savingsGoalInvalid =
    showsSavingsGoal && savingsGoal.trim() !== '' && parseAmount(savingsGoal) === null;

  const trimmedName = name.trim();
  const trimmedUnit = unit.trim();
  // Dil açıkken değişirse metinler yeniden çizilir.
  const { t, tp } = useT();
  const unitText = unitLabel(trimmedUnit);
  // İsmi değişmeyen alışkanlık, eskiden oluşmuş bir tekrar olsa da düzenlenebilir.
  const nameTaken =
    takenNames.some((taken) => isSameName(taken, trimmedName)) &&
    !(habit && isSameName(habitName(habit), trimmedName));
  const missing = [
    !trimmedName && t('form.missing.name'),
    !skipAmount && !trimmedUnit && t('form.missing.unit'),
    !goal && t('form.missing.days'),
    typeof reminder === 'object' &&
      Object.keys(reminder).length === 0 &&
      t('form.missing.reminderDay'),
  ].filter(Boolean);
  const canSave =
    missing.length === 0 &&
    !nameTaken &&
    !dailyTargetInvalid &&
    !quickAddInvalid &&
    !savingsGoalInvalid;
  const toggleWeekday = (index: number) =>
    setWeekdays((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index].sort((a, b) => a - b),
    );
  const save = () => {
    if (!canSave || !goal) return;
    onSave({
      name: trimmedName,
      presetId: resolvePresetId(initial.presetId, trimmedName),
      emoji,
      color,
      unit: normalizeUnit(trimmedUnit) || 'times',
      skipAmount,
      template,
      weekdays: undefined,
      ...goal,
      dailyTarget: parsedDailyTarget ?? undefined,
      quickAdd: quickAdd === null ? undefined : (parseAmount(quickAdd) ?? 0),
      savingsGoal: parseAmount(savingsGoal) ?? undefined,
      reminder,
    });
  };
  const goalChanges =
    habit !== null &&
    goal !== null &&
    !isSameGoal(goal, habit) &&
    hasPastDays;
  const dailyTargetChanges =
    habit !== null &&
    !dailyTargetInvalid &&
    (parsedDailyTarget ?? undefined) !== habit.dailyTarget &&
    hasPastDays;
  const unitChangesHistory =
    habit !== null &&
    !skipAmount &&
    normalizeUnit(trimmedUnit) !== normalizeUnit(habit.unit) &&
    Object.keys({ ...habit.done, ...habit.partial }).length > 0;

  const close = () => {
    if (entered === initiallyEntered) {
      onCancel();
      return;
    }
    Alert.alert(
      t('detail.unsavedTitle'),
      t('detail.unsavedMessage'),
      [
        { text: t('common.keepEditing'), style: 'cancel' },
        { text: t('common.discard'), style: 'destructive', onPress: onCancel },
      ],
      { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
    );
  };
  useEffect(() => {
    requestCloseRef.current = close;
  });

  const toggleReminder = async (on: boolean) => {
    if (!on) {
      setReminder(undefined);
      return;
    }
    if (await requestReminderPermission().catch(() => false)) {
      setReminder(DEFAULT_REMINDER);
      return;
    }
    Alert.alert(
      t('form.permissionTitle'),
      t('form.permissionMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('form.openSettings'), onPress: () => Linking.openSettings() },
      ],
      { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
    );
  };

  const confirmDelete = () => {
    Alert.alert(
      t('form.deleteTitle'),
      t('form.deleteMessage', { name: habit ? habitName(habit) : '' }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: onDelete },
      ],
      { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
    );
  };

  const labelStyle = [styles.label, { color: theme.muted }];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable
          onPress={close}
          hitSlop={12}
          accessibilityRole="button"
          style={styles.headerSide}
        >
          <Text style={[styles.headerButton, { color: theme.muted }]}>
            {habit ? t('common.cancel') : t('common.back')}
          </Text>
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {habit ? t('form.edit') : t('form.new')}
        </Text>
        <Pressable
          onPress={save}
          disabled={!canSave}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          style={[styles.headerSide, styles.headerRight, !canSave && styles.disabled]}
        >
          <Text style={[styles.headerButton, styles.bold, { color: theme.text }]}>
            {t('common.save')}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      >
        {missing.length > 0 && (
          <Text style={[styles.note, { color: theme.muted }]}>
            {t('form.required', { items: missing.join(', ') })}
          </Text>
        )}

        <Text style={labelStyle}>{t('form.name')}</Text>
        <View style={styles.nameRow}>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setChoosingLook(!choosingLook);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: choosingLook }}
            accessibilityLabel={t('form.lookLabel')}
            style={({ pressed }) => [
              styles.look,
              { backgroundColor: badge, borderColor: mark },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.emoji}>{emoji}</Text>
            <View style={[styles.lookIcon, { backgroundColor: theme.text }]}>
              <Ionicons
                name={choosingLook ? 'chevron-up' : 'pencil'}
                size={11}
                color={theme.background}
              />
            </View>
          </Pressable>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('form.namePlaceholder')}
            placeholderTextColor={theme.muted}
            accessibilityLabel={t('form.nameLabel')}
            autoFocus={!initial.name}
            maxLength={50}
            returnKeyType="done"
            keyboardAppearance={theme.dark ? 'dark' : 'light'}
            style={[styles.input, styles.nameInput, { backgroundColor: theme.card, color: theme.text }]}
          />
        </View>
        {nameTaken && (
          <Text style={[styles.note, { color: theme.danger }]} accessibilityLiveRegion="polite">
            {t('form.nameTaken')}
          </Text>
        )}

        {choosingLook && (
          <>
            <Text style={labelStyle}>{t('form.emoji')}</Text>
            <View style={[styles.panel, { backgroundColor: theme.card }]}>
              {emojis.map((item) => {
                const selected = item === emoji;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setEmoji(item)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={item}
                    style={styles.emojiCell}
                  >
                    <View
                      style={[
                        styles.emojiBox,
                        selected && { backgroundColor: badge, borderColor: mark },
                      ]}
                    >
                      <Text style={styles.emoji}>{item}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <Text style={labelStyle}>{t('form.color')}</Text>
            <View style={[styles.panel, { backgroundColor: theme.card }]}>
              {colors.map((item) => {
                const selected = item.hex === color;
                return (
                  <Pressable
                    key={item.hex}
                    onPress={() => setColor(item.hex)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={colorName(item)}
                    style={styles.colorCell}
                  >
                    <View
                      style={[
                        styles.swatch,
                        { backgroundColor: item.hex, borderColor: theme.text + '26' },
                      ]}
                    >
                      {selected && (
                        <Text style={[styles.swatchCheck, { color: readableOn(item.hex, theme) }]}>
                          ✓
                        </Text>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        <View style={[styles.option, styles.optionCard, { backgroundColor: theme.card }]}>
          <View style={styles.optionTexts}>
            <Text style={[styles.optionTitle, { color: theme.text }]}>{t('form.askAmount')}</Text>
            <Text style={[styles.optionNote, { color: theme.muted }]}>
              {skipAmount
                ? t('form.askAmountOff')
                : t('form.askAmountOn')}
            </Text>
          </View>
          <Toggle
            value={!skipAmount}
            label={t('form.askAmount')}
            theme={theme}
            onChange={(on) => setSkipAmount(!on)}
          />
        </View>

        {!skipAmount && templates.length > 0 && (
          <>
            <Text style={labelStyle}>{t('form.detailType')}</Text>
            <View style={[styles.panel, styles.chips, { backgroundColor: theme.card }]}>
              {templates.map((item) => (
                <Chip
                  key={item.id}
                  label={item.label}
                  selected={template === item.id}
                  theme={theme}
                  onPress={() => {
                    setTemplate(item.id);
                    // Zaten uygun bir birimi varsa kayıtların anlamı değişmesin diye korunur.
                    const current = unitId(unit);
                    if (item.unit && !(current && item.units?.includes(current))) {
                      setUnit(item.unit);
                      setCustomUnit(false);
                    }
                  }}
                />
              ))}
            </View>
          </>
        )}

        {!skipAmount && !fixedUnit && (
          <>
            <Pressable
              onPress={() => setChoosingUnit(!choosingUnit)}
              accessibilityRole="button"
              accessibilityState={{ expanded: choosingUnit }}
              accessibilityLabel={t('form.unitLabel', { unit: unitText || t('form.unitNone') })}
              style={[styles.option, styles.optionCard, { backgroundColor: theme.card }]}
            >
              <Text style={[styles.optionTitle, styles.optionTexts, { color: theme.text }]}>
                {t('form.unit')}
              </Text>
              <Text style={[styles.amountUnit, { color: theme.muted }]}>
                {unitText || t('form.select')}
              </Text>
              <Ionicons
                name={choosingUnit ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={theme.muted}
              />
            </Pressable>
            {choosingUnit && (
              <View
                style={[styles.panel, styles.chips, styles.units, { backgroundColor: theme.card }]}
              >
                {(units ?? UNIT_IDS).map((item) => (
                  <Chip
                    key={item}
                    label={unitLabel(item, 2)}
                    selected={!customUnit && unitId(unit) === item}
                    theme={theme}
                    onPress={() => {
                      setCustomUnit(false);
                      setUnit(item);
                      setChoosingUnit(false);
                    }}
                  />
                ))}
                {!units && (
                  <Chip
                    label={t('form.other')}
                    selected={customUnit}
                    theme={theme}
                    onPress={() => {
                      if (customUnit) return;
                      setCustomUnit(true);
                      setUnit('');
                    }}
                  />
                )}
              </View>
            )}
            {customUnit && choosingUnit && (
              <TextInput
                value={unit}
                onChangeText={setUnit}
                placeholder={t('form.customUnitPlaceholder')}
                placeholderTextColor={theme.muted}
                accessibilityLabel={t('form.customUnitLabel')}
                autoFocus={unit === ''}
                autoCapitalize="none"
                maxLength={12}
                returnKeyType="done"
                keyboardAppearance={theme.dark ? 'dark' : 'light'}
                style={[
                  styles.input,
                  styles.customUnit,
                  { backgroundColor: theme.card, color: theme.text },
                ]}
              />
            )}
            {unitChangesHistory && (
              <Text style={[styles.note, { color: theme.muted }]}>
                {t('form.unitChangeNote')}
              </Text>
            )}
          </>
        )}

        {showsSavingsGoal && (
          <>
            <Text style={labelStyle}>{t('form.savingsGoal')}</Text>
            <View style={[styles.amountBox, { backgroundColor: theme.card }]}>
              <TextInput
                value={savingsGoal}
                onChangeText={setSavingsGoal}
                placeholder={t('form.savingsGoalPlaceholder')}
                placeholderTextColor={theme.muted}
                accessibilityLabel={t('form.savingsGoalLabel', { unit: unitText || t('form.optional') })}
                keyboardType="decimal-pad"
                maxLength={12}
                selectTextOnFocus
                keyboardAppearance={theme.dark ? 'dark' : 'light'}
                style={[styles.amountInput, { color: theme.text }]}
              />
              <Text style={[styles.amountUnit, { color: theme.muted }]}>{unitText}</Text>
            </View>
            <Text
              style={[styles.note, { color: savingsGoalInvalid ? theme.danger : theme.muted }]}
              accessibilityLiveRegion="polite"
            >
              {savingsGoalInvalid ? t('form.invalidNumber') : t('form.savingsGoalNote')}
            </Text>
          </>
        )}

        <Text style={labelStyle}>{t('form.goal')}</Text>
        <Segments
          options={[
            { id: 'count', label: t('form.goalCount') },
            { id: 'days', label: t('form.goalDays') },
          ]}
          selected={goalMode}
          theme={theme}
          onSelect={setGoalMode}
        />
        <Text style={labelStyle}>
          {goalMode === 'days'
            ? t('form.whichDays')
            : weeklyTarget === 7
              ? t('form.weeklyEveryDay')
              : tp('form.weeklyPicked', weeklyTarget)}
        </Text>
        <View style={[styles.panel, styles.days, { backgroundColor: theme.card }]}>
          {[1, 2, 3, 4, 5, 6, 7].map((count) => {
            const byDay = goalMode === 'days';
            const selected = byDay ? weekdays.includes(count - 1) : count === weeklyTarget;
            return (
              <Pressable
                key={count}
                onPress={() => (byDay ? toggleWeekday(count - 1) : setWeeklyTarget(count))}
                accessibilityRole={byDay ? 'checkbox' : 'radio'}
                accessibilityState={{ checked: selected }}
                accessibilityLabel={byDay ? dayName(count % 7, 'long') : tp('form.weeklyDayLabel', count)}
                style={[
                  styles.dayButton,
                  { backgroundColor: selected ? theme.accent : theme.subtle },
                  selected && { borderColor: theme.onAccent },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={1.3}
                  style={[
                    styles.dayText,
                    byDay && styles.dayName,
                    { color: selected ? theme.onAccent : theme.text },
                  ]}
                >
                  {byDay ? dayName(count % 7, 'short') : count}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {goalChanges && (
          <Text style={[styles.note, { color: theme.muted }]}>
            {t('form.goalChangeNote')}
          </Text>
        )}

        {!skipAmount && (
          <>
            <Text style={labelStyle}>{t('form.dailyTarget')}</Text>
            <View style={[styles.amountBox, { backgroundColor: theme.card }]}>
              <TextInput
                value={dailyTarget}
                onChangeText={setDailyTarget}
                placeholder={t('form.dailyTargetPlaceholder')}
                placeholderTextColor={theme.muted}
                accessibilityLabel={t('form.dailyTargetLabel', { unit: unitText || t('form.optional') })}
                keyboardType="decimal-pad"
                maxLength={10}
                selectTextOnFocus
                keyboardAppearance={theme.dark ? 'dark' : 'light'}
                style={[styles.amountInput, { color: theme.text }]}
              />
              <Text style={[styles.amountUnit, { color: theme.muted }]}>{unitText}</Text>
            </View>
            {dailyTargetChanges && (
              <Text style={[styles.note, { color: theme.muted }]}>
                {t('form.dailyTargetChangeNote')}
              </Text>
            )}
            {dailyTargetInvalid && (
              <Text style={[styles.note, { color: theme.danger }]} accessibilityLiveRegion="polite">
                {t('form.invalidNumber')}
              </Text>
            )}
          </>
        )}

        {showsQuickAdd && (
          <>
            <Text style={labelStyle}>{t('form.quickAdd')}</Text>
            <View style={[styles.amountBox, { backgroundColor: theme.card }]}>
              <TextInput
                value={quickAddText}
                onChangeText={setQuickAdd}
                placeholder={t('form.quickAddPlaceholder')}
                placeholderTextColor={theme.muted}
                accessibilityLabel={t('form.quickAddLabel', { unit: unitText || t('form.optional') })}
                keyboardType="decimal-pad"
                maxLength={6}
                selectTextOnFocus
                keyboardAppearance={theme.dark ? 'dark' : 'light'}
                style={[styles.amountInput, { color: theme.text }]}
              />
              <Text style={[styles.amountUnit, { color: theme.muted }]}>{unitText}</Text>
            </View>
            <Text
              style={[styles.note, { color: quickAddInvalid ? theme.danger : theme.muted }]}
              accessibilityLiveRegion="polite"
            >
              {quickAddInvalid
                ? t('form.invalidNumber')
                : t('form.quickAddNote')}
            </Text>
          </>
        )}

        <Text style={labelStyle}>{t('form.reminder')}</Text>
        <View style={[styles.panel, styles.reminder, { backgroundColor: theme.card }]}>
          <View style={styles.option}>
            <View style={styles.optionTexts}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>{t('form.notify')}</Text>
              <Text style={[styles.optionNote, { color: theme.muted }]}>
                {t('form.notifyNote')}
              </Text>
            </View>
            <Toggle
              value={reminder !== undefined}
              label={t('form.notify')}
              theme={theme}
              onChange={toggleReminder}
            />
          </View>
          {reminder !== undefined && (
            <ReminderFields
              value={reminder}
              goalDays={goal?.weekdays ?? null}
              theme={theme}
              onChange={setReminder}
            />
          )}
        </View>

        {habit && (
          <Pressable
            onPress={confirmDelete}
            accessibilityRole="button"
            style={[styles.delete, { backgroundColor: theme.card }]}
          >
            <Text style={[styles.deleteText, { color: theme.danger }]}>{t('form.deleteHabit')}</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

type ChipProps = { label: string; selected: boolean; theme: Theme; onPress: () => void };

function Chip({ label, selected, theme, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={[
        styles.chip,
        { backgroundColor: selected ? theme.accent : theme.subtle },
        selected && { borderColor: theme.onAccent },
      ]}
    >
      <Text style={[styles.chipText, { color: selected ? theme.onAccent : theme.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerSide: { minWidth: 72 },
  headerRight: { alignItems: 'flex-end' },
  headerButton: { fontSize: 16 },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  bold: { fontWeight: '700' },
  disabled: { opacity: 0.35 },
  content: { paddingHorizontal: 20 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 20, marginBottom: 8, marginLeft: 4 },
  input: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17 },
  amountBox: { borderRadius: 16, flexDirection: 'row', alignItems: 'center', paddingRight: 16 },
  amountInput: { flex: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 17 },
  amountUnit: { fontSize: 16 },
  panel: { borderRadius: 16, padding: 8, flexDirection: 'row', flexWrap: 'wrap' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  optionCard: { borderRadius: 16, marginTop: 12 },
  reminder: { flexDirection: 'column', flexWrap: 'nowrap', padding: 0 },
  optionTexts: { flex: 1, gap: 2 },
  optionTitle: { fontSize: 16, fontWeight: '600' },
  optionNote: { fontSize: 14 },
  note: { fontSize: 14, marginTop: 8, marginLeft: 4 },
  chips: { gap: 8, padding: 12 },
  units: { marginTop: 8 },
  nameRow: { flexDirection: 'row', gap: 10 },
  nameInput: { flex: 1 },
  look: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookIcon: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  // Çerçeve: bazı pastel paletlerde accent ile subtle birbirine çok yakın.
  chip: {
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { fontSize: 15, fontWeight: '600' },
  customUnit: { marginTop: 8 },
  days: { gap: 6, padding: 12, flexWrap: 'nowrap' },
  dayButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { fontSize: 16, fontWeight: '700' },
  dayName: { fontSize: 13 },
  colorCell: { width: '25%', alignItems: 'center', paddingVertical: 8 },
  swatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchCheck: { fontSize: 18, fontWeight: '700' },
  emojiCell: { width: '16.666%', alignItems: 'center', paddingVertical: 4 },
  emojiBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 24 },
  delete: { marginTop: 32, borderRadius: 16, padding: 16, alignItems: 'center' },
  deleteText: { fontSize: 16, fontWeight: '600' },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  fillRows,
  getVisibleRows,
  isNumberValid,
  parseCount,
  setCount,
  setRowText,
  type DraftItem,
  type ListField,
} from './templates';
import { useT } from './i18n';
import { muscleLabel, MUSCLES, presetMuscle, type MuscleId } from './muscles';
import type { Theme } from './theme';

type Props = {
  field: ListField;
  item: DraftItem;
  theme: Theme;
  /** Hareketin kas grubu; seçilmediyse undefined */
  muscle: MuscleId | undefined;
  onMuscle: (muscle: MuscleId) => void;
  onChange: (item: DraftItem) => void;
  onRename: () => void;
  onDelete: () => void;
};

/** Liste öğesi (örn. hareket): adı, satır sayısı ve her satırın kendi değerleri */
export function ItemCard({ field, item, theme, muscle, onMuscle, onChange, onRename, onDelete }: Props) {
  const { t } = useT();
  const [choosing, setChoosing] = useState(false);
  // Hazır hareketlerin grubu bellidir; yalnızca kullanıcının ekledikleri değiştirilir.
  const fixed = presetMuscle(item.name) !== undefined;
  const tag = muscle ? muscleLabel(muscle) : t('item.muscleChoose');
  const { rows } = field;
  const count = parseCount(field, item.count);
  const visible = getVisibleRows(field, item);
  const keyboardAppearance = theme.dark ? 'dark' : 'light';
  const isCellValid = (index: number, key: string) => {
    const cell = rows.fields.find((sub) => sub.key === key)!;
    return isNumberValid(cell, visible[index][key] ?? '', !cell.optional);
  };
  const rowValid = (index: number) => rows.fields.every((sub) => isCellValid(index, sub.key));
  // Yalnızca yazılmış ama hatalı hücreler uyarılır; boş hücreler zaten göz önünde.
  const hasError = visible.some((row, index) =>
    rows.fields.some((sub) => (row[sub.key] ?? '').trim() !== '' && !isCellValid(index, sub.key)),
  );
  const canFill =
    visible.length > 1 &&
    rowValid(0) &&
    visible.some((row) =>
      rows.fields.some((sub) => (row[sub.key] ?? '') !== (visible[0][sub.key] ?? '')),
    );

  const stepButton = (step: -1 | 1) => {
    const next = (count ?? 0) + step;
    const disabled = next < 1 || next > rows.max;
    return (
      <Pressable
        onPress={() => onChange(setCount(field, item, String(next)))}
        disabled={disabled}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={t(step < 0 ? 'item.decrease' : 'item.increase', {
          name: item.name,
          row: rows.label,
        })}
        style={[styles.step, { backgroundColor: theme.subtle }, disabled && styles.disabled]}
      >
        <Ionicons name={step < 0 ? 'remove' : 'add'} size={20} color={theme.text} />
      </Pressable>
    );
  };

  return (
    <View style={[styles.item, { backgroundColor: theme.card }]}>
      <View style={styles.row}>
        <Pressable
          onPress={onRename}
          accessibilityRole="button"
          accessibilityLabel={t('item.change', { name: item.name })}
          style={styles.name}
        >
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          <Ionicons name="pencil" size={14} color={theme.muted} />
        </Pressable>
        <Pressable
          onPress={() => setChoosing(!choosing)}
          disabled={fixed}
          hitSlop={10}
          accessibilityRole={fixed ? 'text' : 'button'}
          accessibilityLabel={t('item.muscleLabel', { name: item.name, muscle: tag })}
          accessibilityState={fixed ? undefined : { expanded: choosing }}
          style={[styles.tag, { backgroundColor: theme.subtle }]}
        >
          <Text style={[styles.tagText, { color: theme.text }]}>{tag}</Text>
        </Pressable>
        <Pressable
          onPress={onDelete}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={t('item.delete', { name: item.name })}
        >
          <Ionicons name="trash-outline" size={20} color={theme.danger} />
        </Pressable>
      </View>

      {choosing && !fixed && (
        <View style={styles.muscles}>
          {MUSCLES.map((id) => {
            const selected = id === muscle;
            return (
              <Pressable
                key={id}
                onPress={() => {
                  onMuscle(id);
                  setChoosing(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.muscle, { backgroundColor: selected ? theme.accent : theme.subtle }]}
              >
                <Text style={[styles.link, { color: selected ? theme.onAccent : theme.text }]}>
                  {muscleLabel(id)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.row}>
        <Text style={[styles.countLabel, { color: theme.text }]}>{rows.countLabel}</Text>
        {stepButton(-1)}
        <TextInput
          value={item.count}
          onChangeText={(text) => onChange(setCount(field, item, text))}
          keyboardType="number-pad"
          keyboardAppearance={keyboardAppearance}
          placeholder="0"
          placeholderTextColor={theme.muted}
          maxLength={2}
          selectTextOnFocus
          accessibilityLabel={`${item.name}, ${rows.countLabel}`}
          style={[
            styles.input,
            styles.count,
            { backgroundColor: theme.background, color: theme.text },
          ]}
        />
        {stepButton(1)}
      </View>
      {item.count !== '' && count === null && (
        <Text style={[styles.note, { color: theme.danger }]}>
          {t('item.countRange', { max: rows.max })}
        </Text>
      )}

      {visible.length > 0 && (
        <View style={styles.table}>
          <View style={styles.row}>
            <View style={styles.rowLabel} />
            {rows.fields.map((sub) => (
              <Text
                key={sub.key}
                numberOfLines={1}
                style={[styles.columnLabel, { color: theme.muted }]}
              >
                {sub.label}
              </Text>
            ))}
          </View>
          {visible.map((row, index) => (
            <View key={index} style={styles.row}>
              <Text
                maxFontSizeMultiplier={1.3}
                style={[styles.rowLabel, styles.note, { color: theme.muted }]}
              >
                {t('item.rowLabel', { n: index + 1, row: rows.label })}
              </Text>
              {rows.fields.map((sub) => (
                <TextInput
                  key={sub.key}
                  value={row[sub.key] ?? ''}
                  onChangeText={(text) => onChange(setRowText(item, index, sub.key, text))}
                  keyboardType={sub.integer ? 'number-pad' : 'decimal-pad'}
                  keyboardAppearance={keyboardAppearance}
                  placeholder={sub.optional ? '–' : '0'}
                  placeholderTextColor={theme.muted}
                  maxLength={7}
                  selectTextOnFocus
                  accessibilityLabel={t('item.rowFieldLabel', {
                    name: item.name,
                    n: index + 1,
                    row: rows.label,
                    field: sub.label,
                  })}
                  style={[
                    styles.input,
                    styles.cell,
                    { backgroundColor: theme.background, color: theme.text },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      )}
      {hasError && (
        <Text style={[styles.note, { color: theme.danger }]}>
          {t('item.invalidNumber')}
        </Text>
      )}
      {canFill && (
        <Pressable
          onPress={() => onChange(fillRows(item))}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('item.applyToAllLabel', { name: item.name, n: 1, row: rows.label })}
        >
          <Text style={[styles.link, { color: theme.text }]}>
            {t('item.applyToAll', { n: 1, row: rows.label })}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { borderRadius: 16, padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flexShrink: 1, fontSize: 17, fontWeight: '600' },
  countLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  step: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  input: {
    borderRadius: 12,
    paddingVertical: 10,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    minWidth: 0,
  },
  count: { width: 56 },
  table: { gap: 8 },
  rowLabel: { width: 48 },
  columnLabel: { flex: 1, fontSize: 13, textAlign: 'center' },
  cell: { flex: 1 },
  note: { fontSize: 14 },
  tag: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  tagText: { fontSize: 13, fontWeight: '600' },
  muscles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  muscle: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  link: { fontSize: 15, fontWeight: '600' },
});

import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatAmount } from './amount';
import { formatDate, formatShort } from './dates';
import { t, useT } from './i18n';
import type { Target } from './charts';
import { OneLine } from './OneLine';
import type { Habit } from './storage';
import { Tap } from './Tap';
import type { Theme } from './theme';
import { getChange } from './workouts';

/** Kendi grafikleri olan detay türlerinin ortak girdileri */
export type OwnChartsProps = {
  habit: Habit;
  year: number;
  /** 0-11; yılın tamamı için null */
  month: number | null;
  today: string;
  /** Dönemde kayıt yok; yalnızca tüm zamanların rekorları gösterilir. */
  empty: boolean;
  /** Ay görünümünde günlük hedefler */
  dailyTargets?: Target;
  color: string;
  /** Kartların renkleri */
  theme: Theme;
  /** Kartların dışında, sayfanın zemininde duran yazılar için */
  pageTheme: Theme;
};

/** Özet kutusunun kıyas notu; önceki dönemde değer yoksa ya da değer düştüyse boştur. */
export function describeChange(current: number, previous: number): { note?: string; noteLabel?: string } {
  const percent = getChange(current, previous);
  if (percent === null || percent < 0) return {};
  if (percent === 0) return { note: t('workout.same') };
  return { note: t('workout.up', { percent }), noteLabel: t('workout.upLabel', { percent }) };
}

/** Gelişim çizgisinin özeti: ilk ve son değer; son değer ilkinin gerisindeyse dönemin en iyisi */
export function describeProgress(
  values: number[],
  format: (value: number) => string,
  lowerIsBetter = false,
): string {
  if (values.length === 0) return '';
  const [first, last] = [values[0], values[values.length - 1]];
  if (values.length === 1) return format(first);
  if (lowerIsBetter ? last <= first : last >= first) {
    return t('workout.range', { first: format(first), last: format(last) });
  }
  return t('chart.best', { value: format(lowerIsBetter ? Math.min(...values) : Math.max(...values)) });
}

/** Günlük hedefe ulaşılan gün sayısı; hiç yoksa grafiğin nasıl okunacağı */
export function describeReached(reached: number, total: number): string {
  return reached > 0 ? t('move.targetDays', { reached, total }) : t('chart.weeksHint');
}

/** Puan grafiğinin ekseni */
export const RATING_TICKS = [1, 2, 3, 4, 5];

/** 4.25 → "4,3 / 5" */
export function formatRating(value: number): string {
  return t('rating.value', { value: formatAmount(Math.round(value * 10) / 10) });
}

/** Puanın önceki döneme göre artışı; önceki dönemde puan yoksa ya da puan düştüyse yazılmaz. */
export function describeRating(now: number, before: number | null): string | undefined {
  if (before === null) return undefined;
  const difference = Math.round((now - before) * 10) / 10;
  if (difference < 0) return undefined;
  return difference === 0 ? t('workout.same') : t('rating.higher', { value: formatAmount(difference) });
}

type CompareNoteProps = { previous: [string, string]; yearly: boolean; theme: Theme };

/** Kutulardaki okların hangi günlerle kıyasladığı */
export function CompareNote({ previous, yearly, theme }: CompareNoteProps) {
  const { t } = useT();
  const format = yearly ? formatDate : formatShort;
  return (
    <OneLine style={[styles.note, styles.center, { color: theme.muted }]}>
      {t('workout.compareNote', { start: format(previous[0]), end: format(previous[1]) })}
    </OneLine>
  );
}

type ChipRowProps<T> = {
  options: { id: T; label: string }[];
  selected: T;
  theme: Theme;
  onSelect: (id: T) => void;
};

/** Grafik kartının içinde yana kayan seçenekler */
export function ChipRow<T extends string | null>({ options, selected, theme, onSelect }: ChipRowProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipScroll}
      contentContainerStyle={styles.chips}
    >
      {options.map(({ id, label }) => {
        const active = id === selected;
        return (
          <Tap
            key={id ?? ''}
            onPress={() => onSelect(id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, { backgroundColor: active ? theme.accent : theme.subtle }]}
          >
            <Text style={[styles.chipText, { color: active ? theme.onAccent : theme.text }]}>{label}</Text>
          </Tap>
        );
      })}
    </ScrollView>
  );
}

type RowsCardProps = {
  title: string;
  note: string;
  rows: { name: string; value: string; note: string }[];
  theme: Theme;
  /** Satırların altındaki düğme */
  children?: ReactNode;
};

/** Rekorlar ve kıyaslar: solda ad, sağda değer ve altında notu. Satır yoksa çizilmez. */
export function RowsCard({ title, note, rows, theme, children }: RowsCardProps) {
  // Büyük yazıda ad ile değer yan yana sığmaz; değer adın altına iner.
  const stacked = useWindowDimensions().fontScale > 1.3;
  if (rows.length === 0) return null;
  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View>
        <Text style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {title}
        </Text>
        <OneLine style={[styles.note, { color: theme.muted }]}>{note}</OneLine>
      </View>
      {rows.map((row) => (
        <View key={row.name} accessible style={[styles.row, stacked && styles.stacked, { borderTopColor: theme.subtle }]}>
          <OneLine style={[styles.name, stacked && styles.fit, { color: theme.text }]}>{row.name}</OneLine>
          <View style={[styles.texts, stacked && styles.start]}>
            <OneLine style={[styles.value, { color: theme.text }]}>{row.value}</OneLine>
            <OneLine style={[styles.note, { color: theme.muted }]}>{row.note}</OneLine>
          </View>
        </View>
      ))}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  note: { fontSize: 13 },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, paddingTop: 12 },
  stacked: { flexDirection: 'column', alignItems: 'flex-start', gap: 2 },
  texts: { alignItems: 'flex-end', flexShrink: 1 },
  start: { alignItems: 'flex-start' },
  fit: { flex: 0 },
  name: { flex: 1, fontSize: 15 },
  value: { fontSize: 15, fontWeight: '700' },
  // Seçenekler kartın kenarına kadar kayabilsin.
  chipScroll: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  chip: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  chipText: { fontSize: 14, fontWeight: '600' },
});

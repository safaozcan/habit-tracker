import { StyleSheet, Text, View } from 'react-native';

import { formatAmount } from './amount';
import { useT } from './i18n';
import { OneLine } from './OneLine';
import type { Mood } from './sessions';
import type { Theme } from './theme';

const DOT = 14;

/** 3.75 → "3,8" */
export const formatScore = (value: number) => formatAmount(Math.round(value * 10) / 10);

/** Ruh hâlindeki artış: "+1,3"; artmadıysa null */
export function formatRise({ before, after }: Mood): string | null {
  const rise = Math.round((after - before) * 10) / 10;
  return rise > 0 ? `+${formatAmount(rise)}` : null;
}

type Props = { moods: Mood[]; color: string; theme: Theme };

/** Önceki (boş nokta) ve sonraki (dolu nokta) ruh hâli, 1-5 arası çizgide. Puan yoksa çizilmez. */
export function MoodChart({ moods, color, theme }: Props) {
  const { t, tp } = useT();
  if (moods.length === 0) return null;
  const place = (value: number) => ((value - 1) / 4) * 100;
  const dot = (value: number, filled: boolean) => (
    <View
      style={[
        styles.dot,
        {
          left: `${place(value)}%`,
          backgroundColor: filled ? color : theme.card,
          borderColor: color,
        },
      ]}
    />
  );
  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <View>
        <OneLine style={[styles.title, { color: theme.text }]} accessibilityRole="header">
          {t('mood.title')}
        </OneLine>
        <OneLine style={[styles.note, { color: theme.muted }]}>{tp('mood.note', moods[0].count)}</OneLine>
      </View>
      {moods.map((mood) => {
        const { name, before, after } = mood;
        const label = name ?? t('mood.all');
        const rise = formatRise(mood);
        return (
          <View
            key={name ?? ''}
            accessible
            accessibilityLabel={t('mood.row', {
              name: label,
              before: formatScore(before),
              after: formatScore(after),
            })}
            style={styles.group}
          >
            <View style={styles.texts}>
              <OneLine style={[styles.name, { color: theme.text }]}>
                {label}
              </OneLine>
              {rise && <Text style={[styles.value, { color: theme.text }]}>{rise}</Text>}
            </View>
            <View style={styles.track}>
              <View style={[styles.rail, { backgroundColor: theme.subtle }]} />
              <View
                style={[
                  styles.link,
                  {
                    backgroundColor: color,
                    left: `${place(Math.min(before, after))}%`,
                    width: `${place(Math.max(before, after)) - place(Math.min(before, after))}%`,
                  },
                ]}
              />
              {dot(before, false)}
              {dot(after, true)}
            </View>
          </View>
        );
      })}
      <View style={styles.legend}>
        <View style={[styles.mark, { backgroundColor: theme.card, borderColor: color }]} />
        <Text style={[styles.note, { color: theme.muted }]}>{t('mood.before')}</Text>
        <View style={[styles.mark, styles.second, { backgroundColor: color, borderColor: color }]} />
        <Text style={[styles.note, { color: theme.muted }]}>{t('mood.after')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16, gap: 14 },
  title: { fontSize: 16, fontWeight: '700' },
  note: { fontSize: 13 },
  group: { gap: 8 },
  texts: { flexDirection: 'row', gap: 12 },
  name: { flex: 1, fontSize: 15 },
  value: { fontSize: 15, fontWeight: '600' },
  // Uçtaki noktalar kartın içinde kalsın.
  track: { height: DOT, marginHorizontal: DOT / 2, justifyContent: 'center' },
  rail: { height: 4, borderRadius: 2, marginHorizontal: -DOT / 2 },
  link: { position: 'absolute', height: 4 },
  dot: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    marginLeft: -DOT / 2,
    borderRadius: DOT / 2,
    borderWidth: 2.5,
  },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mark: { width: 12, height: 12, borderRadius: 6, borderWidth: 2.5 },
  second: { marginLeft: 10 },
});

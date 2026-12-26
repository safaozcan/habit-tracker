import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { OneLine } from './OneLine';
import type { Theme } from './theme';

type Props = {
  label: string;
  value: string;
  note?: string;
  /** Not simge içeriyorsa ekran okuyucunun söyleyeceği hâli */
  noteLabel?: string;
  theme: Theme;
  /** Değerin altındaki küçük çizim */
  children?: ReactNode;
};

/** Grafiklerin üstündeki özet kutusu */
export function StatTile({ label, value, note, noteLabel, theme, children }: Props) {
  return (
    <View
      accessible
      accessibilityLabel={[label, value, noteLabel ?? note].filter(Boolean).join(', ')}
      style={[styles.tile, { backgroundColor: theme.card }]}
    >
      <OneLine style={[styles.label, { color: theme.muted }]}>{label}</OneLine>
      <OneLine style={[styles.value, { color: theme.text }]}>{value}</OneLine>
      {note && <OneLine style={[styles.label, { color: theme.muted }]}>{note}</OneLine>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flexGrow: 1, flexBasis: '40%', borderRadius: 20, padding: 16, gap: 2 },
  label: { fontSize: 13 },
  value: { fontSize: 20, fontWeight: '700' },
});

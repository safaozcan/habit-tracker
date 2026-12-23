import { StyleSheet, Text, View } from 'react-native';

import { Tap } from './Tap';
import type { Theme } from './theme';

type Props<T extends string> = {
  options: { id: T; label: string }[];
  selected: T;
  theme: Theme;
  onSelect: (id: T) => void;
};

/** Yan yana seçenekler, örn. Aylık / Yıllık */
export function Segments<T extends string>({ options, selected, theme, onSelect }: Props<T>) {
  return (
    <View style={[styles.segments, { backgroundColor: theme.subtle }]} accessibilityRole="tablist">
      {options.map(({ id, label }) => (
        <Tap
          key={id}
          onPress={() => onSelect(id)}
          accessibilityRole="tab"
          accessibilityState={{ selected: id === selected }}
          style={[styles.segment, id === selected && { backgroundColor: theme.card }]}
        >
          <Text style={[styles.text, { color: id === selected ? theme.text : theme.muted }]}>
            {label}
          </Text>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', borderRadius: 14, padding: 4 },
  segment: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  text: { fontSize: 15, fontWeight: '600' },
});

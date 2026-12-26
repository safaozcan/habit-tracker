import { StyleSheet, Text, View } from 'react-native';

import { useT } from './i18n';
import { Tap } from './Tap';
import type { Theme } from './theme';

const FACES = ['😞', '🙁', '😐', '🙂', '😄'];

type Props = {
  label: string;
  /** 1-5; seçilmediyse 0 */
  value: number;
  theme: Theme;
  /** Seçili yüze yeniden dokununca 0 gelir. */
  onChange: (value: number) => void;
};

/** Beş yüzle verilen puan; seçilenin adı altında yazar. */
export function RatingInput({ label, value, theme, onChange }: Props) {
  const { t, tl } = useT();
  const names = tl('rating.labels');
  return (
    <View style={[styles.box, { backgroundColor: theme.card }]}>
      <View style={styles.faces}>
        {FACES.map((face, i) => {
          const selected = value === i + 1;
          return (
            <Tap
              key={face}
              onPress={() => onChange(selected ? 0 : i + 1)}
              accessibilityRole="button"
              accessibilityLabel={t('rating.option', { label, value: i + 1, name: names[i] })}
              accessibilityState={{ selected }}
              style={[
                styles.face,
                { backgroundColor: selected ? theme.accent : theme.subtle },
                selected && { borderColor: theme.onAccent },
              ]}
            >
              <Text maxFontSizeMultiplier={1.3} style={styles.emoji}>
                {face}
              </Text>
            </Tap>
          );
        })}
      </View>
      {value > 0 && (
        <Text style={[styles.name, { color: theme.text }]}>{names[value - 1]}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, padding: 12, gap: 8 },
  faces: { flexDirection: 'row', gap: 8 },
  face: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 24 },
  name: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
});

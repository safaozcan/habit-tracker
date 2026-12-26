import { StyleSheet, Text, View } from 'react-native';

import { OneLine } from './OneLine';
import { Tap } from './Tap';
import type { Theme } from './theme';

type Action = { label: string; onPress: () => void; disabled?: boolean };

type Props = {
  title: string;
  /** Başlığın altındaki küçük yazı, örn. gün */
  note?: string;
  theme: Theme;
  /** Vazgeç ya da geri */
  left?: Action;
  /** Kaydet ya da kapat */
  right?: Action;
};

/** Aşağıdan açılan sayfaların üst satırı. Yazılar büyük yazıda da düğmelerin üstüne binmez. */
export function SheetHeader({ title, note, theme, left, right }: Props) {
  const button = (action: Action | undefined, isRight: boolean) => (
    <View style={[styles.side, isRight && styles.right]}>
      {action && (
        <Tap
          onPress={action.onPress}
          disabled={action.disabled}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityState={{ disabled: !!action.disabled }}
          style={action.disabled && styles.disabled}
        >
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.button, { color: isRight ? theme.text : theme.muted }, isRight && styles.bold]}
          >
            {action.label}
          </Text>
        </Tap>
      )}
    </View>
  );
  return (
    <View style={styles.header}>
      {button(left, false)}
      <View style={styles.texts}>
        <OneLine
          maxFontSizeMultiplier={1.3}
          minimumFontScale={0.75}
          style={[styles.title, { color: theme.text }]}
          accessibilityRole="header"
        >
          {title}
        </OneLine>
        {note && (
          <OneLine maxFontSizeMultiplier={1.3} style={[styles.note, { color: theme.muted }]}>
            {note}
          </OneLine>
        )}
      </View>
      {button(right, true)}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  side: { minWidth: 64, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  texts: { flex: 1, alignItems: 'center' },
  button: { fontSize: 16 },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  bold: { fontWeight: '700' },
  note: { fontSize: 14, textAlign: 'center' },
  disabled: { opacity: 0.35 },
});

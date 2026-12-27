import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { useT } from './i18n';
import { OneLine } from './OneLine';
import { Tap } from './Tap';
import type { Theme } from './theme';

/** Düğmelerin ikonu ve ekran okuyucudaki adı */
const BUTTONS = {
  save: { icon: 'checkmark', name: 'common.save' },
  cancel: { icon: 'close', name: 'common.cancel' },
  close: { icon: 'close', name: 'common.close' },
  back: { icon: 'chevron-back', name: 'common.back' },
} as const;

type Action = { kind: keyof typeof BUTTONS; onPress: () => void; disabled?: boolean };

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

/** Aşağıdan açılan sayfaların üst satırı. Düğme olmasa da yeri ayrılır; başlık hep ortada kalır. */
export function SheetHeader({ title, note, theme, left, right }: Props) {
  const { t } = useT();
  const button = (action: Action | undefined) => {
    if (!action) return <View style={styles.side} />;
    const { icon, name } = BUTTONS[action.kind];
    const isSave = action.kind === 'save';
    return (
      <Tap
        onPress={action.onPress}
        disabled={action.disabled}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t(name)}
        accessibilityState={{ disabled: !!action.disabled }}
        style={[styles.side, action.disabled && styles.disabled]}
      >
        <View style={[styles.circle, { backgroundColor: isSave ? theme.text : theme.card }]}>
          <Ionicons name={icon} size={24} color={isSave ? theme.background : theme.text} />
        </View>
      </Tap>
    );
  };
  return (
    <View style={styles.header}>
      {button(left)}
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
      {button(right)}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    // Daire 44'lük dokunma alanının ortasında durur; kenarı sayfanın 20'lik boşluğuna denk gelir.
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  side: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  note: { fontSize: 14, textAlign: 'center' },
  disabled: { opacity: 0.35 },
});

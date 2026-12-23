import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Theme } from './theme';

/** Sayfa kaydırılınca içerik saatin ve pilin altından geçmesin diye üstteki alanı kapatır. */
export function StatusBarCover({ theme }: { theme: Theme }) {
  const { top } = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      style={[styles.cover, { height: top, backgroundColor: theme.background }]}
    />
  );
}

const styles = StyleSheet.create({ cover: { position: 'absolute', top: 0, left: 0, right: 0 } });

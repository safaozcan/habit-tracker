import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type Props = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };

/** Basılınca soluklaşan düğme; dokunuşun algılandığı hemen anlaşılır. */
export function Tap({ style, ...props }: Props) {
  return <Pressable {...props} style={({ pressed }) => [style, pressed && styles.pressed]} />;
}

const styles = StyleSheet.create({ pressed: { opacity: 0.6 } });

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  /** 0-1 */
  progress: number;
  color: string;
  /** Kartın köşe yarıçapı */
  radius: number;
};

/**
 * Kartın günlük hedefe göre soldan sağa dolan zemini. Kendi alanında kırpılır; kartın kendisi
 * kırpılsaydı onay düğmesinin kutlaması kenarda kesilirdi.
 */
export function CardFill({ progress, color, radius }: Props) {
  const filled = useSharedValue(progress);
  useEffect(() => {
    filled.value = withTiming(progress, { duration: 350, easing: Easing.out(Easing.cubic) });
  }, [progress, filled]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: filled.value }] }));
  return (
    <View style={[styles.clip, { borderRadius: radius }]}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden', pointerEvents: 'none' },
  fill: { flex: 1, transformOrigin: 'left' },
});

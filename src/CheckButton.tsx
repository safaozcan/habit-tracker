import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import type { CheckColors } from './palettes';

const SIZE = 36;
const PARTICLES = Array.from({ length: 8 }, (_, i) => (i / 8) * 2 * Math.PI);

type Props = {
  done: boolean;
  /** Gösterilen gün; gün değişince dolu gelen düğme kutlama yapmaz. */
  day: string;
  label: string;
  colors: CheckColors;
  /** İşaretli değilken çerçevenin, kutlamada parçacıkların rengi */
  color: string;
  onPress: () => void;
};

/**
 * Kartın onay düğmesi. Gün dokunarak ya da hedefe ulaşarak işaretlenince zıplar, çevresine halka ve parçacıklar saçılır.
 * Telefonda "hareketi azalt" açıksa Reanimated animasyonları kendiliğinden atlar.
 */
export function CheckButton({ done, day, label, colors, color, onPress }: Props) {
  const scale = useSharedValue(1);
  const burst = useSharedValue(0);
  const shown = useRef({ done, day });

  useEffect(() => {
    if (done && !shown.current.done && shown.current.day === day) {
      scale.value = withSequence(
        withTiming(0.75, { duration: 80 }),
        withSpring(1, { damping: 9, stiffness: 260, mass: 0.7 }),
      );
      burst.value = 0;
      burst.value = withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) });
    }
    shown.current = { done, day };
  }, [done, day, scale, burst]);

  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: burst.value === 0 ? 0 : 0.7 * (1 - burst.value),
    transform: [{ scale: 1 + burst.value * 0.9 }],
  }));

  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 12, bottom: 12, left: 12 }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.box, pressed && styles.pressed]}
    >
      <View style={styles.effects}>
        <Animated.View style={[styles.circle, { borderColor: colors.color }, ringStyle]} />
        {PARTICLES.map((angle, i) => (
          <Particle
            key={angle}
            angle={angle}
            color={i % 2 === 0 ? colors.color : color}
            burst={burst}
          />
        ))}
      </View>
      <Animated.View
        style={[
          styles.circle,
          { borderColor: color },
          done && { backgroundColor: colors.color, borderColor: colors.color },
          buttonStyle,
        ]}
      >
        {done && <Text style={[styles.mark, { color: colors.onColor }]}>✓</Text>}
      </Animated.View>
    </Pressable>
  );
}

type ParticleProps = { angle: number; color: string; burst: SharedValue<number> };

function Particle({ angle, color, burst }: ParticleProps) {
  const style = useAnimatedStyle(() => {
    const distance = SIZE / 2 + burst.value * 18;
    return {
      opacity: burst.value === 0 ? 0 : 1 - burst.value,
      transform: [
        { translateX: Math.cos(angle) * distance },
        { translateY: Math.sin(angle) * distance },
        { scale: 1 - burst.value * 0.5 },
      ],
    };
  });
  return <Animated.View style={[styles.particle, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, marginLeft: 12 },
  pressed: { opacity: 0.6 },
  effects: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  circle: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { fontSize: 18, fontWeight: '700' },
  particle: {
    position: 'absolute',
    top: SIZE / 2 - 3,
    left: SIZE / 2 - 3,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Renkler ve ölçüler açılış resmiyle (app.json, assets/splash-icon.png) aynıdır; geçiş belli olmasın.
const BACKGROUND = '#0F3D2E';
const TRACK = '#1F5C47';
const RING = '#7CE0A3';
const CHECK = '#FFFFFF';
/** Resimdeki halka 200 genişlikte 107 yer kaplar; 100 birimlik çizimde bu 156'ya denk gelir. */
const SIZE = 156;
/** Halkanın çevresi 188,5; uçlar tam birleşsin diye biraz uzun. */
const LENGTH = 189;
/** Açılış resminde halkanın boş kalan parçası */
const MISSING = 48;

type Props = {
  /** Kayıtlar okundu mu? Okunana kadar tamamlanmış logo bekler. */
  ready: boolean;
  /** Animasyon bitip sayfa göründüğünde çağrılır. */
  onDone: () => void;
};

/** Açılış resminin devamı: halka tamamlanır, tik zıplar, yeşil zemin silinip sayfayı gösterir. */
export function Opening({ ready, onDone }: Props) {
  const reduced = useReducedMotion();
  const ring = useSharedValue(0);
  const check = useSharedValue(1);
  const leaving = useSharedValue(0);
  const [drawn, setDrawn] = useState(false);
  const started = useRef(false);

  const start = () => {
    if (started.current) return;
    started.current = true;
    SplashScreen.hide();
    if (reduced) {
      setDrawn(true);
      return;
    }
    ring.value = withDelay(100, withTiming(1, { duration: 400, easing: Easing.inOut(Easing.cubic) }));
    check.value = withDelay(
      400,
      withSequence(
        withTiming(1.18, { duration: 140 }),
        withTiming(1, { duration: 140 }, () => scheduleOnRN(setDrawn, true)),
      ),
    );
  };

  useEffect(() => {
    if (!ready || !drawn) return;
    leaving.value = withTiming(
      1,
      // Solma, "hareketi azalt" açıkken de kalır; yer değiştiren bir şey yoktur.
      { duration: 260, easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.Never },
      () => scheduleOnRN(onDone),
    );
  }, [ready, drawn, leaving, onDone]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: MISSING * (1 - ring.value) }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: check.value }] }));
  const pageStyle = useAnimatedStyle(() => ({ opacity: 1 - leaving.value }));
  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduced ? 1 : 1 + leaving.value * 0.3 }],
  }));

  return (
    <Animated.View
      onLayout={start}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.page, pageStyle]}
    >
      <StatusBar style="light" />
      <Animated.View style={[styles.logo, logoStyle]}>
        <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
          <Circle cx={50} cy={50} r={30} fill="none" stroke={TRACK} strokeWidth={9} />
          <AnimatedCircle
            cx={50}
            cy={50}
            r={30}
            fill="none"
            stroke={RING}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={[LENGTH, LENGTH]}
            transform="rotate(-90 50 50)"
            animatedProps={ringProps}
          />
        </Svg>
        <Animated.View style={[styles.check, checkStyle]}>
          <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
            <Path
              d="M38 51 L46 59 L63 42"
              fill="none"
              stroke={CHECK}
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  page: {
    ...StyleSheet.absoluteFill,
    backgroundColor: BACKGROUND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: SIZE, height: SIZE },
  check: { ...StyleSheet.absoluteFill },
});

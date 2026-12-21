import { StyleSheet, View } from 'react-native';

type Props = {
  size: number;
  width: number;
  /** 0-1 */
  progress: number;
  color: string;
};

/** Tepeden başlayıp saat yönünde dolan halka. Her yarısı, döndürülen bir yarım çemberin kırpılmış hâlidir. */
export function ProgressRing({ size, width, progress, color }: Props) {
  if (progress <= 0) return null;
  const box = { width: size, height: size, borderRadius: size / 2, borderWidth: width };
  if (progress >= 1) return <View style={[styles.ring, box, { borderColor: color }]} />;

  const angle = progress * 360;
  const half = (side: 'left' | 'right', end: number) => (
    <View style={[styles.half, { width: size / 2, height: size, [side]: 0 }]}>
      <View
        style={[
          styles.arc,
          box,
          {
            [side]: 0,
            borderTopColor: color,
            borderRightColor: color,
            // Döndürülmemiş yay -45° ile 135° arasını kaplar.
            transform: [{ rotate: `${end - 135}deg` }],
          },
        ]}
      />
    </View>
  );
  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      {half('right', Math.min(angle, 180))}
      {angle > 180 && half('left', angle)}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', top: 0, left: 0, pointerEvents: 'none' },
  half: { position: 'absolute', top: 0, overflow: 'hidden' },
  arc: { position: 'absolute', top: 0, borderColor: 'transparent' },
});

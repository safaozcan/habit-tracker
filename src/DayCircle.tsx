import { StyleSheet, Text, View } from 'react-native';

import { dayNumber, isDone } from './dates';
import { isExpected } from './goals';
import type { CardColors } from './habitColors';
import { getProgress } from './records';
import type { Habit } from './storage';

/** Az miktar da görünsün, hedefe çok yaklaşan gün de bitmiş sanılmasın. */
const [MIN_FILL, MAX_FILL] = [0.2, 0.78];

type Props = {
  habit: Habit;
  day: string;
  size: number;
  colors: CardColors;
  /** Bugünü belirten çerçeve */
  outlined?: boolean;
  /** Seçilemeyen (gelecekteki) günlerin zemini çizilmez. */
  enabled?: boolean;
};

/** Gün numarası: yapıldıysa dolu, günlük hedefin altında kaldıysa miktarı kadar soldan dolu */
export function DayCircle({ habit, day, size, colors, outlined, enabled = true }: Props) {
  const { theme, mark, onMark } = colors;
  const done = isDone(habit.done, day);
  const progress = done ? 0 : (getProgress(habit, day) ?? 0);
  const background = done ? mark : isExpected(habit, day) ? theme.subtle : undefined;
  const border = outlined
    ? { borderWidth: 2, borderColor: mark }
    : enabled && !background && { borderWidth: 1, borderColor: theme.subtle };
  const box = { width: size, height: size, borderRadius: size / 2 };

  const number = (color: string) => (
    <Text maxFontSizeMultiplier={1.2} style={[styles.number, { color }]}>
      {dayNumber(day)}
    </Text>
  );
  return (
    <View style={[styles.circle, box, enabled && { backgroundColor: background }]}>
      {number(done ? onMark : theme.muted)}
      {progress > 0 && (
        // Aynı numara dolu kısımda kendi rengiyle yeniden çizilir; ikisinde de okunur.
        <View
          style={[
            styles.fill,
            {
              width: Math.min(MAX_FILL, Math.max(MIN_FILL, progress)) * size,
              backgroundColor: mark,
            },
          ]}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View style={[styles.circle, box]}>{number(onMark)}</View>
        </View>
      )}
      {border && <View style={[StyleSheet.absoluteFill, box, border]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  number: { fontSize: 14, fontWeight: '600' },
});

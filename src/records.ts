import { Alert } from 'react-native';

import { formatAmount } from './amount';
import { formatLong } from './dates';
import type { Habit } from './storage';
import { summarize } from './templates';
import type { Theme } from './theme';

/** Günün tek satırlık özeti; miktar ya da detay girilmemişse null. */
export function getDaySummary(habit: Habit, day: string): string | null {
  const details = habit.details?.[day];
  if (details) return summarize(details, habit.unit);
  const amount = habit.done[day];
  return amount && !habit.skipAmount ? `${formatAmount(amount)} ${habit.unit}` : null;
}

/** Günün miktar hedefine göre durumu: "3 / 8 bardak", ulaşıldıysa "8 / 8 bardak ✓". Hedef yoksa null. */
export function getDailyGoal(habit: Habit, day: string): string | null {
  if (habit.skipAmount || !habit.dailyTarget) return null;
  const amount = habit.done[day] ?? 0;
  const reached = amount >= habit.dailyTarget ? ' ✓' : '';
  return `${formatAmount(amount)} / ${formatAmount(habit.dailyTarget)} ${habit.unit}${reached}`;
}

/** İşareti kaldırmak girilmiş bir bilgiyi de silecekse önce sorar. */
export function confirmUnmark(habit: Habit, day: string, theme: Theme, onConfirm: () => void) {
  const summary = getDaySummary(habit, day);
  if (!summary) {
    onConfirm();
    return;
  }
  Alert.alert(
    'İşaret kaldırılsın mı?',
    `${formatLong(day)} için girdiğin bilgiler de silinecek: ${summary}`,
    [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaldır', style: 'destructive', onPress: onConfirm },
    ],
    { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
  );
}

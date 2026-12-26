import { Alert } from 'react-native';

import { formatAmount } from './amount';
import { formatLong } from './dates';
import { t } from './i18n';
import { dailyTargetOn } from './goals';
import type { Habit } from './storage';
import { getTemplate, getTotal, summarize, type Details } from './templates';
import type { Theme } from './theme';
import { unitLabel } from './units';

/** Günün kaydı. complete: miktar hedefin altında olsa da gün yapıldı sayılır. */
export type DayRecord = { amount: number; details?: Details; complete?: boolean };

/** O günkü miktar hedefi; miktar sorulmuyorsa ya da hedef yoksa undefined */
export function getTarget(habit: Habit, day: string): number | undefined {
  return habit.skipAmount ? undefined : dailyTargetOn(habit, day);
}

/** Günde girilen miktar; hedefin altında kalan günler de dahildir. */
export function getAmount(habit: Habit, day: string): number {
  return habit.done[day] ?? habit.partial?.[day] ?? 0;
}

/** Günlük hedefin ne kadarı doldu: 0-1. Hedef yoksa null, yapıldı sayılan günde 1. */
export function getProgress(habit: Habit, day: string): number | null {
  const target = getTarget(habit, day);
  if (!target) return null;
  return day in habit.done ? 1 : Math.min(1, getAmount(habit, day) / target);
}

/** Günün kaydını yazar; null kaydı siler. Hedefin altında kalan gün yapıldı sayılmaz. */
export function setRecord(habit: Habit, day: string, record: DayRecord | null): Habit {
  const done = { ...habit.done };
  const partial = { ...habit.partial };
  const details = { ...habit.details };
  delete done[day];
  delete partial[day];
  delete details[day];
  if (record) {
    const { amount, complete } = record;
    const target = getTarget(habit, day);
    if (complete || !target || amount >= target) done[day] = amount;
    else if (amount > 0 || record.details) partial[day] = amount;
    if (record.details) details[day] = record.details;
  }
  return {
    ...habit,
    done,
    details,
    partial: Object.keys(partial).length > 0 ? partial : undefined,
  };
}

const hasItems = (details: Details | undefined) =>
  !!details && Object.values(details.values).some((value) => Array.isArray(value) && value.length > 0);

/** Kaydedilen detayların gün toplamı */
export function getDetailAmount(habit: Habit, day: string, details: Details): number {
  const template = getTemplate(details.template);
  // Hareketler gelmeden önce girilmiş bir toplam, boş kaydetmekle ya da yalnızca tür eklemekle kaybolmasın.
  if (template.fixedUnit && !hasItems(details) && !hasItems(habit.details?.[day])) {
    return getAmount(habit, day);
  }
  return getTotal(template, details.values, habit.unit);
}

/** Günlük hedefi değişen alışkanlığın o günkü kaydını yeni hedefe göre yeniden değerlendirir. */
export function rejudgeDay(before: Habit, after: Habit, day: string): Habit {
  const [old, target] = [getTarget(before, day), getTarget(after, day)];
  if (old === target || after.skipAmount) return after;
  const isDone = day in after.done;
  if (!isDone && after.partial?.[day] === undefined) return after;
  // Miktarsız işaret ve hedef düşerken zaten yapılmış gün olduğu gibi kalır.
  if (isDone && (!after.done[day] || !target || (old && target < old))) return after;
  return setRecord(after, day, {
    amount: getAmount(after, day),
    details: after.details?.[day],
  });
}

/** Günün tek satırlık özeti; miktar ya da detay girilmemişse null. */
export function getDaySummary(habit: Habit, day: string): string | null {
  const details = habit.details?.[day];
  if (details) return summarize(details, habit.unit);
  const amount = getAmount(habit, day);
  return amount && !habit.skipAmount ? `${formatAmount(amount)} ${unitLabel(habit.unit, amount)}` : null;
}

/** Karttaki kısa hâli: özetin ilk iki bilgisi. Tamamı alışkanlığın sayfasında görünür. */
export function getShortSummary(habit: Habit, day: string): string | null {
  return getDaySummary(habit, day)?.split(' · ').slice(0, 2).join(' · ') ?? null;
}

/** Günün notunu değiştirir; boş not kaydı siler. */
export function setNote(habit: Habit, day: string, text: string): Habit {
  const notes = { ...habit.notes };
  const note = text.trim();
  if (note) notes[day] = note;
  else delete notes[day];
  return { ...habit, notes };
}

/** Günlük hedefe kalan miktar: "3 bardak kaldı". Yarım kalmış bir kayıt yoksa null. */
export function getRemaining(habit: Habit, day: string): string | null {
  const target = getTarget(habit, day);
  const amount = habit.partial?.[day];
  if (!target || amount === undefined || amount >= target) return null;
  const left = Math.round((target - amount) * 100) / 100;
  return t('record.remaining', { amount: formatAmount(left), unit: unitLabel(habit.unit, left) });
}

/** Günün miktar hedefine göre durumu: "3 / 8 bardak", ulaşıldıysa "8 / 8 bardak ✓". Hedef yoksa null. */
export function getDailyGoal(habit: Habit, day: string): string | null {
  const target = getTarget(habit, day);
  if (!target) return null;
  const amount = getAmount(habit, day);
  const reached = amount >= target ? ' ✓' : '';
  return `${formatAmount(amount)} / ${formatAmount(target)} ${unitLabel(habit.unit, target)}${reached}`;
}

/** İşareti ya da yarım kaydı kaldırmak girilmiş bir bilgiyi de silecekse önce sorar. */
export function confirmUnmark(habit: Habit, day: string, theme: Theme, onConfirm: () => void) {
  const summary = getDaySummary(habit, day);
  if (!summary) {
    onConfirm();
    return;
  }
  Alert.alert(
    t(day in habit.done ? 'record.unmarkTitle' : 'record.deleteTitle'),
    t('record.unmarkMessage', { date: formatLong(day), summary }),
    [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('record.remove'), style: 'destructive', onPress: onConfirm },
    ],
    { cancelable: true, userInterfaceStyle: theme.dark ? 'dark' : 'light' },
  );
}

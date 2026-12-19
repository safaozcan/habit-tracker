import { formatAmount } from './amount';
import { addDays, isDone, toKey } from './dates';
import type { Habit } from './storage';

export type HabitStats = {
  /** Dönemde yapılan gün sayısı */
  count: number;
  /** Dönemde girilen miktarların toplamı */
  total: number;
  /** Haftalık hedefe göre dönemde yapılması gereken gün sayısı */
  planned: number;
};

/** Alışkanlığın takip edildiği ilk gün. */
export function firstDay(habit: Habit): string {
  return Object.keys(habit.done).reduce((min, day) => (day < min ? day : min), habit.createdOn);
}

/** Takibin son günü: bugün ya da alışkanlık silindiyse silinmeden önceki son gün. */
export function lastDay(habit: Habit, today: string): string {
  if (!habit.deletedOn) return today;
  // Silindiği gün yapılmışsa o gün de sayılır; yapılmamışsa hedefe eklenmez.
  return isDone(habit.done, habit.deletedOn) ? habit.deletedOn : addDays(habit.deletedOn, -1);
}

/** Özetlerde gösterilecek en az bir günü var mı? */
export function hasHistory(habit: Habit, today: string): boolean {
  return firstDay(habit) <= lastDay(habit, today);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
}

/**
 * Dönemin özeti; alışkanlık o dönemde takip edilmiyorsa null.
 * Hedef yalnızca alışkanlığın eklendiği günden bugüne (ya da silinene) kadar olan günlere göre
 * hesaplanır; böylece ay ya da yıl ortasında hedef olduğundan düşük görünmez.
 */
export function getHabitStats(
  habit: Habit,
  start: string,
  end: string,
  today: string,
): HabitStats | null {
  const first = firstDay(habit);
  const from = first > start ? first : start;
  const last = lastDay(habit, today);
  const to = last < end ? last : end;
  if (from > to) return null;

  const amounts = Object.entries(habit.done)
    .filter(([day]) => day >= from && day <= to)
    .map(([, amount]) => amount);
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  return {
    count: amounts.length,
    total: Math.round(total * 100) / 100,
    planned: Math.max(1, Math.round((habit.weeklyTarget * daysBetween(from, to)) / 7)),
  };
}

/** En fazla 100. Aşağı yuvarlanır: hedef gerçekten tutmadan %100 görünmez. */
export function getPercent({ count, planned }: HabitStats): number {
  return Math.min(100, Math.floor((count / planned) * 100));
}

/** Hedef aşıldıysa kaç katına çıkıldığı: "Hedefin 1,5 katı". Aşılmadıysa null. */
export function getOverGoal(count: number, planned: number): string | null {
  if (count <= planned) return null;
  const ratio = Math.floor((count / planned) * 100) / 100;
  return ratio > 1 ? `Hedefin ${formatAmount(ratio)} katı` : 'Hedefin üstünde';
}

/** Genel başarı; bir alışkanlıktaki fazlalık diğerindeki eksiği kapatmaz. */
export function getOverallPercent(all: HabitStats[]): number {
  const planned = all.reduce((sum, item) => sum + item.planned, 0);
  const reached = all.reduce((sum, item) => sum + Math.min(item.count, item.planned), 0);
  return planned === 0 ? 0 : Math.floor((reached / planned) * 100);
}

/** month: 0-11 */
export function monthRange(year: number, month: number): [string, string] {
  return [toKey(new Date(year, month, 1)), addDays(toKey(new Date(year, month + 1, 1)), -1)];
}

export function yearRange(year: number): [string, string] {
  return [`${year}-01-01`, `${year}-12-31`];
}

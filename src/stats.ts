import { addDays, countWeek, isDone, toKey, weekdayIndex, weekStart } from './dates';
import { getWeekTarget, goalOn, isExpected, isPaused } from './goals';
import type { Habit } from './storage';

export type HabitStats = {
  /** Dönemde yapılan gün sayısı */
  count: number;
  /** Dönemde girilen miktarların toplamı */
  total: number;
  /** Haftalık hedefe göre dönemde yapılması gereken gün sayısı */
  planned: number;
};

// Kayıtlar yerinde değiştirilmez, her değişiklikte yeni nesne oluşur; o yüzden nesneye bağlı
// saklanan sonuç eskimez. Yıllık özet aynı alışkanlığı onlarca kez sorar.
const entriesCache = new WeakMap<Habit['done'], [string, number][]>();

const NONE: Habit['done'] = {};

/** Gün ve miktarlar, eskiden yeniye */
function getEntries(done: Habit['done']): [string, number][] {
  let entries = entriesCache.get(done);
  if (!entries) {
    entries = Object.entries(done).sort(([a], [b]) => (a < b ? -1 : 1));
    entriesCache.set(done, entries);
  }
  return entries;
}

/** Alışkanlığın takip edildiği ilk gün. */
export function firstDay(habit: Habit): string {
  const starts = [habit.done, habit.partial ?? NONE].map((days) => getEntries(days)[0]?.[0]);
  return starts.reduce<string>(
    (first, day) => (day && day < first ? day : first),
    habit.createdOn,
  );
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

/** İki gün arasındaki gün sayısı, ikisi de dahil */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
}

/**
 * Dönemin özeti; alışkanlık o dönemde takip edilmiyorsa ya da dönemde ne planlı günü ne de
 * kaydı varsa null.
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

  const pick = (days: Habit['done']) =>
    getEntries(days)
      .filter(([day]) => day >= from && day <= to)
      .map(([, amount]) => amount);
  const amounts = pick(habit.done);
  // Günlük hedefin altında kalan günler yapılmış sayılmaz ama miktarları toplanır.
  const partial = pick(habit.partial ?? NONE);
  const planned = getPlannedDays(habit, from, to);
  if (planned === 0 && amounts.length + partial.length === 0) return null;
  const total = [...amounts, ...partial].reduce((sum, amount) => sum + amount, 0);
  return {
    count: amounts.length,
    total: Math.round(total * 100) / 100,
    planned: Math.max(1, Math.round(planned)),
  };
}

/** İki gün arasında hedeflenen gün sayısı; hedef arada değiştiyse her gün kendi hedefiyle sayılır. */
function getPlannedDays(habit: Habit, from: string, to: string): number {
  if (!habit.goalHistory && !habit.weekdays && !habit.pauses) return (habit.weeklyTarget * daysBetween(from, to)) / 7;
  // Yuvarlama hatası birikmesin diye günlerin payı yedide bir cinsinden toplanır.
  let sevenths = 0;
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (isPaused(habit, day)) continue;
    const { weeklyTarget, weekdays } = goalOn(habit, day);
    if (!weekdays) sevenths += weeklyTarget;
    else if (weekdays.includes(weekdayIndex(day))) sevenths += 7;
  }
  return sevenths / 7;
}

/**
 * Kesintisiz yapılan gün sayısı. Bugün henüz işaretlenmediyse seri bozulmuş
 * sayılmaz; dünden geriye doğru sayılır. Ara verilen ve planda olmayan günler
 * seriyi bozmaz.
 */
export function getStreak(habit: Habit, today: string): number {
  const first = firstDay(habit);
  let day = isDone(habit.done, today) ? today : addDays(today, -1);
  let streak = 0;
  for (; day >= first; day = addDays(day, -1)) {
    if (isDone(habit.done, day)) streak += 1;
    else if (isExpected(habit, day)) break;
  }
  return streak;
}

/**
 * Haftalık hedefe üst üste ulaşılan hafta sayısı. Bu haftanın hedefi henüz
 * tutmadıysa seri bozulmuş sayılmaz; geçen haftadan geriye doğru sayılır. Tamamında
 * ara verilen haftalar atlanır.
 */
export function getWeeklyStreak(habit: Habit, today: string): number {
  const firstWeek = weekStart(firstDay(habit));
  const thisWeek = weekStart(today);
  let streak = 0;
  for (let monday = thisWeek; monday >= firstWeek; monday = addDays(monday, -7)) {
    const target = getWeekTarget(habit, monday);
    if (target === 0) continue;
    if (countWeek(habit.done, monday) >= target) streak += 1;
    else if (monday !== thisWeek) break;
  }
  return streak;
}

/** En fazla 100. Aşağı yuvarlanır: hedef gerçekten tutmadan %100 görünmez. */
export function getPercent({ count, planned }: HabitStats): number {
  return Math.min(100, Math.floor((count / planned) * 100));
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

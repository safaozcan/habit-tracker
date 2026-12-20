// Günler, cihazın yerel saatine göre "YYYY-AA-GG" anahtarlarıyla tutulur.
// (toISOString UTC kullandığı için gece yarısı civarında yanlış güne kayardı.)

export const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export function toKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function fromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(key: string, amount: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + amount);
  return toKey(date);
}

/** Bugün dahil son 7 gün, eskiden yeniye. */
export function lastSevenDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
}

/** "19 Aralık Cumartesi" */
export function formatLong(key: string): string {
  const date = fromKey(key);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${DAYS[date.getDay()]}`;
}

/** "19 Aralık" */
export function formatShort(key: string): string {
  const date = fromKey(key);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "19 Aralık 2026" */
export function formatDate(key: string): string {
  const date = fromKey(key);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "Aralık 2026" */
export function formatMonth(key: string): string {
  const date = fromKey(key);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "Cumartesi" */
export function dayLong(key: string): string {
  return DAYS[fromKey(key).getDay()];
}

export function dayShort(key: string): string {
  return DAYS_SHORT[fromKey(key).getDay()];
}

export function dayNumber(key: string): number {
  return fromKey(key).getDate();
}

/** Gün işaretli mi? Miktar girilmeden işaretlenen günün değeri 0'dır. */
export function isDone(done: Record<string, number>, day: string): boolean {
  return day in done;
}

/**
 * Kesintisiz yapılan gün sayısı. Bugün henüz işaretlenmediyse seri bozulmuş
 * sayılmaz; dünden geriye doğru sayılır.
 */
export function getStreak(done: Record<string, number>, today: string): number {
  let day = isDone(done, today) ? today : addDays(today, -1);
  let streak = 0;
  while (isDone(done, day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

/** Haftanın kaçıncı günü: Pazartesi 0, Pazar 6 */
export function weekdayIndex(key: string): number {
  return (fromKey(key).getDay() + 6) % 7;
}

/** Haftanın ilk günü (Pazartesi). */
export function weekStart(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

function countWeek(done: Record<string, number>, monday: string): number {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((day) => isDone(done, day))
    .length;
}

/** İçinde bulunulan haftada (Pazartesi-Pazar) yapılan gün sayısı. */
export function getWeekCount(done: Record<string, number>, today: string): number {
  return countWeek(done, weekStart(today));
}

/**
 * Haftalık hedefe üst üste ulaşılan hafta sayısı. Bu haftanın hedefi henüz
 * tutmadıysa seri bozulmuş sayılmaz; geçen haftadan geriye doğru sayılır.
 */
export function getWeeklyStreak(
  done: Record<string, number>,
  today: string,
  weeklyTarget: number,
): number {
  let monday = weekStart(today);
  if (countWeek(done, monday) < weeklyTarget) monday = addDays(monday, -7);
  let streak = 0;
  while (countWeek(done, monday) >= weeklyTarget) {
    streak += 1;
    monday = addDays(monday, -7);
  }
  return streak;
}

// Günler, cihazın yerel saatine göre "YYYY-AA-GG" anahtarlarıyla tutulur.
// (toISOString UTC kullandığı için gece yarısı civarında yanlış güne kayardı.)

import { getLanguageTag, t } from './i18n';

type Width = 'long' | 'short' | 'narrow';

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Etkin dilin Intl biçimleyicisi; aynı seçenekler için önbellekten gelir. */
function formatter(options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const tag = getLanguageTag();
  const id = `${tag}|${JSON.stringify(options)}`;
  let found = formatters.get(id);
  if (!found) {
    found = new Intl.DateTimeFormat(tag, options);
    formatters.set(id, found);
  }
  return found;
}

/** Tek bir parçanın (ay adı, gün adı) metni. Intl çıktısının dizilişi motorlara göre değişebileceğinden
 * parçalardan alınır; dizilişi dil dosyalarındaki kalıplar belirler. */
function part(date: Date, type: 'weekday' | 'month', width: Width): string {
  const parts = formatter({ [type]: width }).formatToParts(date);
  return parts.find((item) => item.type === type)?.value ?? '';
}

/** Haftanın günü adı (0 = Pazar). */
export function dayName(weekday: number, width: Width): string {
  // 3 Ocak 2021 Pazar'dır.
  return part(new Date(2021, 0, 3 + weekday), 'weekday', width);
}

/** Pazartesiyle başlayan haftanın gün adları. */
export function weekdayLabels(width: Width): string[] {
  return Array.from({ length: 7 }, (_, i) => dayName((i + 1) % 7, width));
}

/** Ay adı (0 = Ocak). */
export function monthName(month: number): string {
  return part(new Date(2021, month, 1), 'month', 'long');
}

/** Yılın bütün ay adları. */
export function monthNames(): string[] {
  return Array.from({ length: 12 }, (_, month) => monthName(month));
}

/** "Aralık 2026" */
export function formatMonthYear(month: number, year: number): string {
  return t('dates.monthYear', { month: monthName(month), year });
}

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
  return t('dates.long', {
    day: date.getDate(),
    month: monthName(date.getMonth()),
    weekday: dayName(date.getDay(), 'long'),
  });
}

/** "19 Aralık" */
export function formatShort(key: string): string {
  const date = fromKey(key);
  return t('dates.short', { day: date.getDate(), month: monthName(date.getMonth()) });
}

/** "19 Aralık 2026" */
export function formatDate(key: string): string {
  const date = fromKey(key);
  return t('dates.full', {
    day: date.getDate(),
    month: monthName(date.getMonth()),
    year: date.getFullYear(),
  });
}

/** "Aralık 2026" */
export function formatMonth(key: string): string {
  const date = fromKey(key);
  return formatMonthYear(date.getMonth(), date.getFullYear());
}

/** "Cumartesi" */
export function dayLong(key: string): string {
  return dayName(fromKey(key).getDay(), 'long');
}

export function dayShort(key: string): string {
  return dayName(fromKey(key).getDay(), 'short');
}

export function dayNumber(key: string): number {
  return fromKey(key).getDate();
}

/** Gün işaretli mi? Miktar girilmeden işaretlenen günün değeri 0'dır. */
export function isDone(done: Record<string, number>, day: string): boolean {
  return day in done;
}

/** Haftanın kaçıncı günü: Pazartesi 0, Pazar 6 */
export function weekdayIndex(key: string): number {
  return (fromKey(key).getDay() + 6) % 7;
}

/** Haftanın ilk günü (Pazartesi). */
export function weekStart(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

/** Pazartesiyle başlayan haftada yapılan gün sayısı */
export function countWeek(done: Record<string, number>, monday: string): number {
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i)).filter((day) => isDone(done, day))
    .length;
}

/** İçinde bulunulan haftada (Pazartesi-Pazar) yapılan gün sayısı. */
export function getWeekCount(done: Record<string, number>, today: string): number {
  return countWeek(done, weekStart(today));
}

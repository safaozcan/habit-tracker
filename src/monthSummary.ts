import { getDoneSeries, getLongestStreak, round } from './charts';
import { addDays, dayNumber, DAYS, formatShort, isDone, MONTHS, weekStart } from './dates';
import {
  firstDay,
  getHabitStats,
  getOverallPercent,
  getPercent,
  lastDay,
  monthRange,
  type HabitStats,
} from './stats';
import type { Habit } from './storage';

/** Aylık özetin hesapları. month: 0-11 */

export type DayRate = {
  day: string;
  /** O gün yapılan alışkanlık sayısı */
  done: number;
  /** O gün takipte olan alışkanlık sayısı; gelecekte 0'dır. */
  tracked: number;
};

export type HabitMonth = { habit: Habit; stats: HabitStats };

// --- Türkçe ekler ---

const ONES = ['', "'i", "'si", "'ü", "'ü", "'i", "'sı", "'si", "'i", "'u"];
const TENS = ['', "'u", "'si", "'u", "'ı", "'si", "'ı", "'i", "'i", "'ı"];

/** 2 → "2'si", 73 → "73'ü" (0-100) */
export function withPossessive(value: number): string {
  if (value === 0) return "0'ı";
  if (value === 100) return "100'ü";
  return `${value}${ONES[value % 10] || TENS[value / 10]}`;
}

/** 73 → "73'ünü" */
export function withAccusative(value: number): string {
  const text = withPossessive(value);
  return `${text}n${text[text.length - 1]}`;
}

const FRONT_MONTHS = ['Eylül', 'Ekim'];
const HARD_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Mayıs', 'Ağustos', 'Aralık'];

/** "Kasım'da" */
export function inMonth(month: number): string {
  const name = MONTHS[month];
  return `${name}'${HARD_MONTHS.includes(name) ? 't' : 'd'}${FRONT_MONTHS.includes(name) ? 'e' : 'a'}`;
}

/** "Kasım'la" */
function withMonth(month: number): string {
  const name = MONTHS[month];
  return `${name}'l${FRONT_MONTHS.includes(name) ? 'e' : 'a'}`;
}

// --- Takvim ---

/** Ayın her günü için yapılan ve takipteki alışkanlık sayıları */
export function getDayRates(
  habits: Habit[],
  year: number,
  month: number,
  today: string,
): DayRate[] {
  const [start, end] = monthRange(year, month);
  const spans = habits.map((habit) => ({
    done: habit.done,
    first: firstDay(habit),
    last: lastDay(habit, today),
  }));
  const rates: DayRate[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) {
    const active = spans.filter(({ first, last }) => first <= day && day <= last);
    rates.push({
      day,
      done: active.filter(({ done }) => isDone(done, day)).length,
      tracked: active.length,
    });
  }
  return rates;
}

/** O gün takipte olan alışkanlıklar, yapılanlar ve yapılmayanlar olarak */
export function getDayHabits(
  habits: Habit[],
  day: string,
  today: string,
): { done: Habit[]; missed: Habit[] } {
  const active = habits.filter((habit) => firstDay(habit) <= day && day <= lastDay(habit, today));
  return {
    done: active.filter((habit) => isDone(habit.done, day)),
    missed: active.filter((habit) => !isDone(habit.done, day)),
  };
}

/** Yoğunluk kademesi: 0 hiç, 1 düşük, 2 orta, 3 yüksek, 4 tam. Takipsiz günde null. */
export function getLevel({ done, tracked }: DayRate): number | null {
  if (tracked === 0) return null;
  if (done === 0) return 0;
  if (done === tracked) return 4;
  const ratio = done / tracked;
  if (ratio <= 1 / 3) return 1;
  return ratio <= 2 / 3 ? 2 : 3;
}

/** "12 Aralık: 3 alışkanlıktan 2'si yapıldı" */
export function describeDay({ day, done, tracked }: DayRate, today: string): string {
  const date = formatShort(day);
  if (tracked === 0) return `${date}: ${day > today ? 'henüz gelmedi' : 'takip yok'}`;
  if (tracked === 1) return `${date}: 1 alışkanlık ${done ? 'yapıldı' : 'yapılmadı'}`;
  if (done === 0) return `${date}: ${tracked} alışkanlıktan hiçbiri yapılmadı`;
  if (done === tracked) return `${date}: ${tracked} alışkanlığın hepsi yapıldı`;
  return `${date}: ${tracked} alışkanlıktan ${withPossessive(done)} yapıldı`;
}

// --- Önceki ayla karşılaştırma ---

export type Comparison = {
  text: string;
  /** Ay bitmediyse kıyaslanan kısım: "ayın ilk 20 günü karşılaştırıldı" */
  note: string | null;
};

/**
 * Önceki aya göre puan farkı; önceki ayda takip yoksa null. İçinde bulunulan ay, önceki ayın
 * yalnızca aynı güne kadarki kısmıyla kıyaslanır.
 */
export function getMonthComparison(
  habits: Habit[],
  year: number,
  month: number,
  today: string,
  percent: number,
): Comparison | null {
  const [previousYear, previous] = month === 0 ? [year - 1, 11] : [year, month - 1];
  const [start, end] = monthRange(previousYear, previous);
  const isCurrent = today <= monthRange(year, month)[1];
  const sameDay = addDays(start, dayNumber(today) - 1);
  const partial = isCurrent && sameDay < end;

  const stats = habits.flatMap(
    (habit) => getHabitStats(habit, start, partial ? sameDay : end, today) ?? [],
  );
  if (stats.length === 0) return null;

  const diff = percent - getOverallPercent(stats);
  const from = `${inMonth(previous)}n`;
  const text =
    diff === 0
      ? `${withMonth(previous)} aynı`
      : `${from} ${Math.abs(diff)} puan ${diff > 0 ? 'iyi' : 'geride'}`;
  const days = dayNumber(sameDay);
  return {
    text,
    note: partial ? `ayın ilk ${days === 1 ? '' : `${days} `}günü karşılaştırıldı` : null,
  };
}

// --- İçgörüler ---

const MAX_UNITS = 3;

/** Girilen miktarların birime göre toplamı; en çok kayıt girilen birimler önce */
export function getUnitTotals(items: HabitMonth[]): { unit: string; total: number }[] {
  const units = new Map<string, { total: number; count: number }>();
  for (const { habit, stats } of items) {
    if (habit.skipAmount || stats.total === 0) continue;
    const { total, count } = units.get(habit.unit) ?? { total: 0, count: 0 };
    units.set(habit.unit, { total: round(total + stats.total), count: count + stats.count });
  }
  return [...units]
    .sort(([, a], [, b]) => b.count - a.count)
    .slice(0, MAX_UNITS)
    .map(([unit, { total }]) => ({ unit, total }));
}

/** Pazartesiden pazara ortalama tamamlanma oranı (0-1) */
export function getWeekdayRates(rates: DayRate[]): number[] {
  return Array.from({ length: 7 }, (_, i) => {
    const days = rates.filter(({ day, tracked }) => tracked > 0 && addDays(weekStart(day), i) === day);
    const sum = days.reduce((total, { done, tracked }) => total + done / tracked, 0);
    return days.length === 0 ? 0 : sum / days.length;
  });
}

const MIN_WEEKDAY_DAYS = 14;

export type Insights = {
  best: { name: string; percent: number } | null;
  hardest: { name: string; count: number; planned: number } | null;
  streak: { name: string; days: number } | null;
  totals: { unit: string; total: number }[];
  weekday: { name: string; index: number; rates: number[] } | null;
};

/** Ayın öne çıkanları; anlamlı olmayanlar null ya da boştur. */
export function getInsights(
  items: HabitMonth[],
  rates: DayRate[],
  start: string,
  end: string,
  today: string,
): Insights {
  const ranked = items
    .map(({ habit: { name }, stats }) => ({ name, percent: getPercent(stats), ...stats }))
    .sort((a, b) => b.percent - a.percent || b.count - a.count);
  const best = ranked[0];
  const hardest = ranked[ranked.length - 1];

  const streak = items
    .map(({ habit }) => ({
      name: habit.name,
      days: getLongestStreak(getDoneSeries(habit, start, end)),
    }))
    .reduce<{ name: string; days: number } | null>(
      (longest, item) => (item.days > (longest?.days ?? 1) ? item : longest),
      null,
    );

  // Bugün daha bitmediği için ortalamayı düşürmesin.
  const finished = rates.filter(({ day, tracked }) => tracked > 0 && day < today);
  const averages = getWeekdayRates(finished);
  const highest = Math.max(...averages);
  const index = averages.indexOf(highest);
  const hasWeekday =
    finished.length >= MIN_WEEKDAY_DAYS && averages.some((value) => value !== highest);

  return {
    best: best && best.percent > 0 ? best : null,
    // En iyiyle aynı yüzdedeyse (tek alışkanlık, hepsi %100) zorlanılan bir şey yoktur.
    hardest: hardest && hardest.percent < best.percent ? hardest : null,
    streak,
    totals: getUnitTotals(items),
    weekday: hasWeekday ? { name: DAYS[(index + 1) % 7], index, rates: averages } : null,
  };
}

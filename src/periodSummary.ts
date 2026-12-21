import { getLongestStreak, round } from './charts';
import { addDays, dayNumber, DAYS, formatShort, isDone, MONTHS, weekdayIndex } from './dates';
import { isExpected } from './goals';
import {
  daysBetween,
  firstDay,
  getHabitStats,
  getOverallPercent,
  getPercent,
  lastDay,
  monthRange,
  yearRange,
  type HabitStats,
} from './stats';
import type { Habit } from './storage';

/** Aylık ve yıllık özetin ekrandan bağımsız hesapları. month: 0-11 */

export type DayRate = {
  day: string;
  /** O gün yapılan alışkanlık sayısı */
  done: number;
  /** O gün takipte ve planda olan (ya da yapılan) alışkanlık sayısı; gelecekte 0'dır. */
  tracked: number;
};

/** Alışkanlığın dönem içindeki özeti */
export type HabitPeriod = { habit: Habit; stats: HabitStats };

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

/** 22 → "22'sinde" */
function withLocative(value: number): string {
  const text = withPossessive(value);
  return `${text}n${'iü'.includes(text[text.length - 1]) ? 'de' : 'da'}`;
}

// Yılın okunuşundaki son sözcüğe göre (2026 → altı, 2030 → otuz)
const YEAR_FROM = ['', 'den', 'den', 'ten', 'ten', 'ten', 'dan', 'den', 'den', 'dan'];
const YEAR_TENS_FROM = ['den', 'dan', 'den', 'dan', 'tan', 'den', 'tan', 'ten', 'den', 'dan'];
const YEAR_WITH = ['', 'le', 'yle', 'le', 'le', 'le', 'yla', 'yle', 'le', 'la'];
const YEAR_TENS_WITH = ['le', 'la', 'yle', 'la', 'la', 'yle', 'la', 'le', 'le', 'la'];

function yearSuffix(year: number, ones: string[], tens: string[]): string {
  return ones[year % 10] || tens[Math.floor(year / 10) % 10];
}

/** "2025'ten" */
function fromYear(year: number): string {
  return `${year}'${yearSuffix(year, YEAR_FROM, YEAR_TENS_FROM)}`;
}

/** "2026'da" */
export function inYear(year: number): string {
  return fromYear(year).slice(0, -1);
}

/** "2025'le" */
function withYear(year: number): string {
  return `${year}'${yearSuffix(year, YEAR_WITH, YEAR_TENS_WITH)}`;
}

// --- Günler ---

/** Ara verilen ya da planda olmayan gün, yalnızca yapıldıysa hesaba katılır. */
const counts = (habit: Habit, day: string) => isDone(habit.done, day) || isExpected(habit, day);

/** Dönemin her günü için yapılan ve takipteki alışkanlık sayıları */
export function getDayRates(
  habits: Habit[],
  start: string,
  end: string,
  today: string,
): DayRate[] {
  const spans = habits.map((habit) => ({
    habit,
    first: firstDay(habit),
    last: lastDay(habit, today),
  }));
  const rates: DayRate[] = [];
  for (let day = start; day <= end; day = addDays(day, 1)) {
    const active = spans.filter(
      ({ habit, first, last }) => first <= day && day <= last && counts(habit, day),
    );
    rates.push({
      day,
      done: active.filter(({ habit }) => isDone(habit.done, day)).length,
      tracked: active.length,
    });
  }
  return rates;
}

/** O gün takipte ve planda olan alışkanlıklar, yapılanlar ve yapılmayanlar olarak */
export function getDayHabits(
  habits: Habit[],
  day: string,
  today: string,
): { done: Habit[]; missed: Habit[] } {
  const active = habits.filter(
    (habit) => firstDay(habit) <= day && day <= lastDay(habit, today) && counts(habit, day),
  );
  return {
    done: active.filter((habit) => isDone(habit.done, day)),
    missed: active.filter((habit) => !isDone(habit.done, day)),
  };
}

/** En az bir alışkanlık yapılan gün sayısı */
export function getActiveDays(rates: DayRate[]): number {
  return rates.filter(({ done }) => done > 0).length;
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

// --- Önceki dönemle karşılaştırma ---

export type Comparison = {
  text: string;
  /** Dönem bitmediyse kıyaslanan kısım: "ayın ilk 20 günü karşılaştırıldı" */
  note: string | null;
};

/** Verilen aralığa göre puan farkı; o aralıkta takip yoksa null */
function compare(
  habits: Habit[],
  start: string,
  end: string,
  today: string,
  percent: number,
  names: { from: string; same: string },
): string | null {
  const stats = habits.flatMap((habit) => getHabitStats(habit, start, end, today) ?? []);
  if (stats.length === 0) return null;
  const diff = percent - getOverallPercent(stats);
  if (diff === 0) return `${names.same} aynı`;
  return `${names.from} ${Math.abs(diff)} puan ${diff > 0 ? 'iyi' : 'geride'}`;
}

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

  const text = compare(habits, start, partial ? sameDay : end, today, percent, {
    from: `${inMonth(previous)}n`,
    same: withMonth(previous),
  });
  if (!text) return null;
  const days = dayNumber(sameDay);
  return {
    text,
    note: partial ? `ayın ilk ${days === 1 ? '' : `${days} `}günü karşılaştırıldı` : null,
  };
}

/**
 * Önceki yıla göre puan farkı; önceki yılda takip yoksa null. İçinde bulunulan yıl, önceki yılın
 * yalnızca aynı tarihe kadarki kısmıyla kıyaslanır.
 */
export function getYearComparison(
  habits: Habit[],
  year: number,
  today: string,
  percent: number,
): Comparison | null {
  const [start, end] = yearRange(year - 1);
  // 29 Şubat'ın önceki yılda karşılığı yoktur.
  const date = today.slice(5) === '02-29' ? '02-28' : today.slice(5);
  const sameDay = `${year - 1}-${date}`;
  const partial = today <= yearRange(year)[1] && sameDay < end;
  const text = compare(habits, start, partial ? sameDay : end, today, percent, {
    from: fromYear(year - 1),
    same: withYear(year - 1),
  });
  if (!text) return null;
  const range = sameDay === start ? '1 Ocak' : `1 Ocak–${formatShort(sameDay)}`;
  return { text, note: partial ? `${range} karşılaştırıldı` : null };
}

// --- Yılın ayları ---

export type MonthSummary = {
  month: number;
  /** Genel yüzde; o ay takip yoksa null */
  percent: number | null;
  /** Takipte alışkanlık olan gün sayısı */
  tracked: number;
  /** En az bir alışkanlık yapılan gün sayısı */
  active: number;
  isFuture: boolean;
};

/** Yılın 12 ayı. rates: yılın bütün günleri */
export function getMonthSummaries(
  habits: Habit[],
  rates: DayRate[],
  year: number,
  today: string,
): MonthSummary[] {
  return MONTHS.map((_, month) => {
    const [start, end] = monthRange(year, month);
    const stats = habits.flatMap((habit) => getHabitStats(habit, start, end, today) ?? []);
    const days = rates.filter(({ day }) => day >= start && day <= end);
    return {
      month,
      percent: stats.length === 0 ? null : getOverallPercent(stats),
      tracked: days.filter(({ tracked }) => tracked > 0).length,
      active: getActiveDays(days),
      isFuture: start > today,
    };
  });
}

/** "Mart: 31 günün 22'sinde en az bir alışkanlık, hedeflerin %74'ü" */
export function describeMonth({ month, percent, tracked, active, isFuture }: MonthSummary): string {
  const name = MONTHS[month];
  if (percent === null) return `${name}: ${isFuture ? 'henüz gelmedi' : 'takip yok'}`;
  if (active === 0) return `${name}: ${tracked} günün hiçbirinde alışkanlık yapılmadı`;
  const days = `${tracked} günün ${withLocative(active)} en az bir alışkanlık`;
  return `${name}: ${days}, hedeflerin %${withPossessive(percent)}`;
}

type RatedMonth = { month: number; percent: number };

/** En iyi ve en zor ay; yüzdesi farklı iki ay yoksa null */
export function getBestAndHardestMonth(
  months: MonthSummary[],
): { best: RatedMonth; hardest: RatedMonth } | null {
  const rated = months.flatMap(({ month, percent }) =>
    percent === null ? [] : [{ month, percent }],
  );
  if (rated.length === 0) return null;
  const best = rated.reduce((a, b) => (b.percent > a.percent ? b : a));
  const hardest = rated.reduce((a, b) => (b.percent < a.percent ? b : a));
  return best.percent === hardest.percent ? null : { best, hardest };
}

// --- İçgörüler ---

const MAX_UNITS = 3;

/** Girilen miktarların birime göre toplamı; en çok kayıt girilen birimler önce */
export function getUnitTotals(items: HabitPeriod[]): { unit: string; total: number }[] {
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
  const sums = Array<number>(7).fill(0);
  const counts = Array<number>(7).fill(0);
  for (const { day, done, tracked } of rates) {
    if (tracked === 0) continue;
    const index = weekdayIndex(day);
    sums[index] += done / tracked;
    counts[index] += 1;
  }
  return sums.map((sum, i) => (counts[i] === 0 ? 0 : sum / counts[i]));
}

const MIN_WEEKDAY_DAYS = 14;

export type Insights = {
  best: { name: string; percent: number } | null;
  hardest: { name: string; count: number; planned: number } | null;
  streak: { name: string; days: number } | null;
  totals: { unit: string; total: number }[];
  weekday: { name: string; index: number; rates: number[] } | null;
};

/** Dönemin öne çıkanları; anlamlı olmayanlar null ya da boştur. */
export function getInsights(
  items: HabitPeriod[],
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
      days: getLongestStreak(habit, start, end, today),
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

// Birkaç günlük bir ayın yüzdesi tesadüfidir.
const MIN_MONTH_DAYS = 7;
const MIN_STEADY_MONTHS = 3;
const MIN_STEADY_PERCENT = 50;

/**
 * Aylık yüzdeleri en az dalgalanan alışkanlık ve en düşük ayı. En az 3 ay takip edilmiş ve hiçbir
 * ayı %50'nin altına düşmemiş olmalı; yoksa her ay yapılmayan da istikrarlı görünürdü.
 */
export function getSteadiest(
  habits: Habit[],
  year: number,
  today: string,
): { name: string; lowest: number } | null {
  const candidates = habits.flatMap((habit) => {
    const first = firstDay(habit);
    const last = lastDay(habit, today);
    const percents = MONTHS.flatMap((_, month) => {
      const [start, end] = monthRange(year, month);
      const from = first > start ? first : start;
      const to = last < end ? last : end;
      if (from > to || daysBetween(from, to) < MIN_MONTH_DAYS) return [];
      const stats = getHabitStats(habit, start, end, today);
      return stats ? [getPercent(stats)] : [];
    });
    const lowest = Math.min(...percents);
    if (percents.length < MIN_STEADY_MONTHS || lowest < MIN_STEADY_PERCENT) return [];
    const mean = percents.reduce((sum, value) => sum + value, 0) / percents.length;
    const variance =
      percents.reduce((sum, value) => sum + (value - mean) ** 2, 0) / percents.length;
    return [{ name: habit.name, lowest, mean, deviation: Math.sqrt(variance) }];
  });
  candidates.sort((a, b) => a.deviation - b.deviation || b.mean - a.mean);
  return candidates[0] ?? null;
}

/** Yıl içinde eklenen ve bırakılan alışkanlık sayısı */
export function getYearChanges(habits: Habit[], year: number): { added: number; dropped: number } {
  const [start, end] = yearRange(year);
  const inside = (day: string | undefined) => day !== undefined && day >= start && day <= end;
  return {
    added: habits.filter(({ createdOn }) => inside(createdOn)).length,
    dropped: habits.filter(({ deletedOn }) => inside(deletedOn)).length,
  };
}

export type YearInsights = Insights & {
  steadiest: { name: string; lowest: number } | null;
  changes: { added: number; dropped: number };
};

/** Yılın öne çıkanları. rates: yılın bütün günleri */
export function getYearInsights(
  habits: Habit[],
  items: HabitPeriod[],
  rates: DayRate[],
  year: number,
  today: string,
): YearInsights {
  return {
    ...getInsights(items, rates, ...yearRange(year), today),
    steadiest: getSteadiest(habits, year, today),
    changes: getYearChanges(habits, year),
  };
}

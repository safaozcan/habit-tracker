/** Aylık ve yıllık özetin ekrandan bağımsız hesapları. month: 0-11 */

import { getLongestStreak, round } from './charts';
import { addDays, dayNumber, formatShort, isDone, monthName, monthNames, weekdayIndex, weekdayLabels } from './dates';
import { t, tp } from './i18n';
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
import { inYear, withAccusative, withPossessive } from './i18n/grammar/tr';
import { normalizeUnit } from './units';
import { habitName } from './habitName';

export { inYear, withAccusative, withPossessive };

export type DayRate = {
  day: string;
  /** O gün yapılan alışkanlık sayısı */
  done: number;
  /** O gün takipte ve planda olan (ya da yapılan) alışkanlık sayısı; gelecekte 0'dır. */
  tracked: number;
};

/** Alışkanlığın dönem içindeki özeti */
export type HabitPeriod = { habit: Habit; stats: HabitStats };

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
  if (tracked === 0) return t(day > today ? 'summary.dayNotYet' : 'summary.dayNoTracking', { date });
  if (done === 0) return tp('summary.dayPlanned', tracked, { date });
  if (tracked === 1) return t('summary.dayOneDone', { date });
  if (done === tracked) return t('summary.dayAllDone', { date, tracked });
  return t('summary.daySomeDone', { date, tracked, done });
}

// --- Özet cümlesi ---

/** Yüzde bunun altındaysa cümle yüzdeyi değil, alışkanlık yapılan günleri anlatır. */
const MIN_HEADLINE_PERCENT = 50;

type Headline = {
  year: number;
  /** 0-11; yıllık özette null */
  month: number | null;
  percent: number;
  /** En az bir alışkanlık yapılan gün sayısı */
  activeDays: number;
  isCurrent: boolean;
};

/**
 * Dönemin özet cümlesi; hep yapılanı anlatır. Hiçbir şey yapılmadıysa süren dönemde ilk adıma
 * çağırır, geçmiş dönemde null döner.
 */
export function getHeadline({ year, month, percent, activeDays, isCurrent }: Headline): string | null {
  if (percent >= MIN_HEADLINE_PERCENT) {
    if (month === null) return t('summary.hitYear', { year, percent });
    return isCurrent
      ? t('summary.hitCurrentMonth', { percent })
      : t('summary.hitMonth', { month: monthName(month), percent });
  }
  if (activeDays === 0) return isCurrent ? t('summary.firstStep') : null;
  if (month === null) return tp('summary.activeDays', activeDays);
  return isCurrent
    ? tp('summary.activeCurrentMonth', activeDays)
    : tp('summary.activeMonth', activeDays, { month: monthName(month) });
}

// --- Önceki dönemle karşılaştırma ---

export type Comparison = {
  text: string;
  /** Dönem bitmediyse kıyaslanan kısım: "ayın ilk 20 günü karşılaştırıldı" */
  note: string | null;
};

/** Verilen aralığa göre puan farkı; o aralıkta takip yoksa ya da fark düşüşse null */
function compare(
  habits: Habit[],
  start: string,
  end: string,
  today: string,
  percent: number,
  describe: { better: (points: number) => string; same: string },
): string | null {
  const stats = habits.flatMap((habit) => getHabitStats(habit, start, end, today) ?? []);
  if (stats.length === 0) return null;
  const diff = percent - getOverallPercent(stats);
  // Henüz bir şey yapılmadıysa "aynı" demek de bir şey anlatmaz.
  if (diff < 0 || percent === 0) return null;
  return diff === 0 ? describe.same : describe.better(diff);
}

/**
 * Önceki aya göre puan farkı; önceki ayda takip yoksa ya da ay daha iyi değilse null. İçinde bulunulan ay, önceki ayın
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

  const previousName = monthName(previous);
  const text = compare(habits, start, partial ? sameDay : end, today, percent, {
    better: (points) => tp('summary.betterThanMonth', points, { month: previousName }),
    same: t('summary.sameAsMonth', { month: previousName }),
  });
  if (!text) return null;
  const days = dayNumber(sameDay);
  return {
    text,
    note: partial ? tp('summary.monthPartialNote', days) : null,
  };
}

/**
 * Önceki yıla göre puan farkı; önceki yılda takip yoksa ya da yıl daha iyi değilse null. İçinde bulunulan yıl, önceki yılın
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
  const previousYear = year - 1;
  const text = compare(habits, start, partial ? sameDay : end, today, percent, {
    better: (points) => tp('summary.betterThanYear', points, { year: previousYear }),
    same: t('summary.sameAsYear', { year: previousYear }),
  });
  if (!text) return null;
  const note =
    sameDay === start
      ? t('summary.yearNoteFirstDay')
      : t('summary.yearNoteRange', { date: formatShort(sameDay) });
  return { text, note: partial ? note : null };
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
  return monthNames().map((_, month) => {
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
  const name = monthName(month);
  if (percent === null) return t(isFuture ? 'summary.monthNotYet' : 'summary.monthNoTracking', { month: name });
  if (active === 0) return tp('summary.monthTracked', tracked, { month: name });
  return tp('summary.monthSomeDone', tracked, { month: name, active, percent });
}

/** En iyi ay; yüzdesi farklı iki ay yoksa null */
export function getBestMonth(months: MonthSummary[]): { month: number; percent: number } | null {
  const rated = months.flatMap(({ month, percent }) =>
    percent === null ? [] : [{ month, percent }],
  );
  if (rated.length === 0) return null;
  const best = rated.reduce((a, b) => (b.percent > a.percent ? b : a));
  return rated.every(({ percent }) => percent === best.percent) ? null : best;
}

// --- İçgörüler ---

const MAX_UNITS = 3;

/** Girilen miktarların birime göre toplamı; en çok kayıt girilen birimler önce */
export function getUnitTotals(items: HabitPeriod[]): { unit: string; total: number }[] {
  const units = new Map<string, { total: number; count: number }>();
  for (const { habit, stats } of items) {
    if (habit.skipAmount || stats.total === 0) continue;
    const unit = normalizeUnit(habit.unit);
    const { total, count } = units.get(unit) ?? { total: 0, count: 0 };
    units.set(unit, { total: round(total + stats.total), count: count + stats.count });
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
  /** En çok gün yapılan alışkanlık; en iyiyle aynıysa null */
  most: { name: string; count: number } | null;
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
    .map(({ habit, stats }) => ({ name: habitName(habit), percent: getPercent(stats), ...stats }))
    .sort((a, b) => b.percent - a.percent || b.count - a.count);
  const best = ranked[0];
  const [most] = [...ranked].sort((a, b) => b.count - a.count);

  const streak = items
    .map(({ habit }) => ({
      name: habitName(habit),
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
    most: most && most.count > 0 && most !== best ? most : null,
    streak,
    totals: getUnitTotals(items),
    weekday: hasWeekday ? { name: weekdayLabels('long')[index], index, rates: averages } : null,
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
    const percents = monthNames().flatMap((_, month) => {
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
    return [{ name: habitName(habit), lowest, mean, deviation: Math.sqrt(variance) }];
  });
  candidates.sort((a, b) => a.deviation - b.deviation || b.mean - a.mean);
  return candidates[0] ?? null;
}

/** Yıl içinde eklenen alışkanlık sayısı */
export function getAddedCount(habits: Habit[], year: number): number {
  const [start, end] = yearRange(year);
  return habits.filter(({ createdOn }) => createdOn >= start && createdOn <= end).length;
}

export type YearInsights = Insights & {
  steadiest: { name: string; lowest: number } | null;
  added: number;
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
    added: getAddedCount(habits, year),
  };
}

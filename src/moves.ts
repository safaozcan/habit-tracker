import { getAmountSeries, round } from './charts';
import { addDays, weekStart } from './dates';
import { getAmountKey } from './quickAdd';
import type { Habit } from './storage';
import { getTemplate } from './templates';
import { normalizeUnit } from './units';

/** Bir günün koşusu ya da yürüyüşü. Girilmemiş ölçü yoktur; süre dakikadır. */
export type Move = {
  day: string;
  type?: string;
  distance?: number;
  duration?: number;
  steps?: number;
};

/** Toplanabilen ölçüler */
export type Metric = 'distance' | 'duration' | 'steps';

/** Günün toplamı olan ölçü: koşuda mesafe, yürüyüşte alışkanlığın birimi */
export function getMainMetric(habit: Habit): Metric {
  return getAmountKey(habit.template, habit.unit) as Metric;
}

/** Mesafe kilometre mi? Koşunun birimi değiştirilmişse tempo ve mesafe sınırları anlamsızdır. */
export function hasKm(habit: Habit): boolean {
  return !!getTemplate(habit.template).units || normalizeUnit(habit.unit) === 'km';
}

/** Aralıktaki günler, eskiden yeniye. Detaysız girilmiş miktarlar ana ölçüye sayılır. */
export function getMoves(habit: Habit, start = '', end = '9999'): Move[] {
  const main = getMainMetric(habit);
  const amounts = getAmountSeries(habit, start, end);
  const details = Object.fromEntries(
    Object.entries(habit.details ?? {}).filter(
      ([day, { template }]) => template === habit.template && day >= start && day <= end,
    ),
  );
  const days = [...new Set([...Object.keys(amounts), ...Object.keys(details)])].sort();
  return days.flatMap((day) => {
    const { type, distance, duration, steps } = (details[day]?.values ?? {}) as Partial<Move>;
    const move: Move = { day, type, distance, duration, steps };
    if (amounts[day]) move[main] = amounts[day];
    return move.distance || move.duration || move.steps ? [move] : [];
  });
}

const sum = (moves: Move[], metric: Metric) =>
  round(moves.reduce((total, move) => total + (move[metric] ?? 0), 0));

/** Ortalama tempo (dk/km); yalnızca hem mesafesi hem süresi olan günler katılır. */
export function getPace(moves: Move[]): number | null {
  const timed = moves.filter(({ distance, duration }) => distance && duration);
  const minutes = timed.reduce((total, { duration = 0 }) => total + duration, 0);
  const km = timed.reduce((total, { distance = 0 }) => total + distance, 0);
  return km > 0 ? minutes / km : null;
}

export type MoveTotals = Record<Metric, number> & { count: number; pace: number | null };

export function getMoveTotals(moves: Move[]): MoveTotals {
  return {
    count: moves.length,
    distance: sum(moves, 'distance'),
    duration: sum(moves, 'duration'),
    steps: sum(moves, 'steps'),
    pace: getPace(moves),
  };
}

/** Ölçünün en yüksek olduğu gün; eşitlikte ilki. Hiç girilmediyse null */
export function getBest(moves: Move[], metric: Metric): Move | null {
  return moves.reduce<Move | null>(
    (best, move) => ((move[metric] ?? 0) > (best?.[metric] ?? 0) ? move : best),
    null,
  );
}

/** En az bu kadar km olan günlerin en hızlısı; ortalama tempoya göredir. */
export function getFastest(moves: Move[], km: number): { move: Move; pace: number } | null {
  return moves.reduce<{ move: Move; pace: number } | null>((best, move) => {
    const pace = (move.distance ?? 0) >= km ? getPace([move]) : null;
    return pace !== null && (!best || pace < best.pace) ? { move, pace } : best;
  }, null);
}

/** Toplam mesafesi en çok olan hafta (Pazartesi-Pazar) */
export function getBestWeek(moves: Move[]): { start: string; end: string; distance: number } | null {
  const weeks = new Map<string, number>();
  for (const { day, distance = 0 } of moves) {
    const start = weekStart(day);
    weeks.set(start, round((weeks.get(start) ?? 0) + distance));
  }
  const [best] = [...weeks].sort(([, a], [, b]) => b - a);
  return best && best[1] > 0
    ? { start: best[0], end: addDays(best[0], 6), distance: best[1] }
    : null;
}

/** Türü girilmiş günlerin ana ölçüsü, türe göre; çoktan aza */
export function getMoveTypes(moves: Move[], metric: Metric): { name: string; value: number }[] {
  const totals = new Map<string, number>();
  for (const move of moves) {
    if (move.type) totals.set(move.type, round((totals.get(move.type) ?? 0) + (move[metric] ?? 0)));
  }
  return [...totals]
    .map(([name, value]) => ({ name, value }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value);
}

/** Türü girilmiş son gün ile aynı türdeki önceki; yoksa null */
export function getLastPair(moves: Move[]): { last: Move; previous: Move } | null {
  const typed = moves.filter(({ type }) => type);
  const last = typed[typed.length - 1];
  const same = typed.filter(({ day, type }) => type === last.type && day < last.day);
  return same.length > 0 ? { last, previous: same[same.length - 1] } : null;
}

const PACE_STEPS = [5, 10, 15, 30, 60, 120, 300, 600];

/** Tempo ekseni: en fazla 5 aralık, saniyenin yuvarlak katlarında */
export function getPaceTicks(paces: number[]): number[] {
  const [min, max] = [Math.min(...paces) * 60, Math.max(...paces) * 60];
  const range = (step: number) => {
    const first = Math.floor(min / step + 1e-6);
    return { first, last: Math.max(first + 1, Math.ceil(max / step - 1e-6)) };
  };
  const step =
    PACE_STEPS.find((item) => range(item).last - range(item).first <= 5) ??
    Math.ceil((max - min) / 240) * 60;
  const { first, last } = range(step);
  return Array.from({ length: last - first + 1 }, (_, i) => ((first + i) * step) / 60);
}

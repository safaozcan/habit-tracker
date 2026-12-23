import { getAmountSeries } from './charts';
import { average } from './sessions';
import type { Habit } from './storage';
import { clockMinutes } from './templates';

/**
 * Uyanılan güne yazılan bir gece. Saatler, gece yarısı ortalamayı bozmasın diye bir önceki öğlenden
 * itibaren dakikadır: 23:30 → 690, ertesi sabah 07:00 → 1140.
 */
export type Night = {
  day: string;
  hours?: number;
  bed?: number;
  wake?: number;
  /** 1-5 */
  quality?: number;
};

const NOON = 720;
const DAY = 1440;

const fromNoon = (clock: string) => (clockMinutes(clock) - NOON + DAY) % DAY;

/** 690 → "23:30" */
export function formatClock(minutes: number): string {
  const clock = (Math.round(minutes) + NOON) % DAY;
  return `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`;
}

/** Aralıktaki geceler, eskiden yeniye. Yalnızca süresi girilmiş eski günler de sayılır. */
export function getNights(habit: Habit, start = '', end = '9999'): Night[] {
  const amounts = getAmountSeries(habit, start, end);
  const details = Object.fromEntries(
    Object.entries(habit.details ?? {}).filter(
      ([day, { template }]) => template === 'sleep' && day >= start && day <= end,
    ),
  );
  const days = [...new Set([...Object.keys(amounts), ...Object.keys(details)])].sort();
  return days.map((day) => {
    const { bed, wake, quality } = details[day]?.values ?? {};
    const bedAt = typeof bed === 'string' ? fromNoon(bed) : undefined;
    let wakeAt = typeof wake === 'string' ? fromNoon(wake) : undefined;
    // Öğleni aşan uyku da yatıştan sonra bitsin.
    if (wakeAt !== undefined && bedAt !== undefined && wakeAt < bedAt) wakeAt += DAY;
    return {
      day,
      hours: amounts[day],
      bed: bedAt,
      wake: wakeAt,
      quality: typeof quality === 'number' ? quality : undefined,
    };
  });
}

export type SleepMeasure = 'hours' | 'quality' | 'bed' | 'wake';

export function getAverage(nights: Night[], measure: SleepMeasure): number | null {
  return average(nights.map((night) => night[measure]));
}

/** Yatış saatinin ortalamasından ne kadar oynadığı, dakika; üç geceden azsa null */
export function getBedSpread(nights: Night[]): number | null {
  const beds = nights.flatMap(({ bed }) => (bed === undefined ? [] : [bed]));
  const mean = average(beds);
  if (mean === null || beds.length < 3) return null;
  return average(beds.map((bed) => Math.abs(bed - mean)));
}

/** Ölçünün en büyük (ya da en küçük) olduğu gece; eşitlikte ilki */
export function getExtreme(nights: Night[], measure: SleepMeasure, sign: 1 | -1): Night | null {
  return nights.reduce<Night | null>((best, night) => {
    const [value, top] = [night[measure], best?.[measure]];
    if (value === undefined) return best;
    return top === undefined || value * sign > top * sign ? night : best;
  }, null);
}

/** Süre aralıkları, saat: alt sınır dahil, üst sınır hariç */
export const HOUR_GROUPS = [
  { from: 0, to: 6 },
  { from: 6, to: 7 },
  { from: 7, to: 8 },
  { from: 8, to: Infinity },
];

/** Uyku süresine göre ortalama kalite; puanı olan gecesi bulunmayan aralık yoktur. */
export function getQualityByHours(
  nights: Night[],
): { from: number; to: number; quality: number }[] {
  return HOUR_GROUPS.flatMap(({ from, to }) => {
    const quality = getAverage(
      nights.filter(({ hours }) => hours !== undefined && hours >= from && hours < to),
      'quality',
    );
    return quality === null ? [] : [{ from, to, quality }];
  });
}

const CLOCK_STEPS = [15, 30, 60, 120, 180, 240, 360];

/** Saat ekseni: en fazla 5 aralık, yuvarlak saatlerde */
export function getClockTicks(values: number[]): number[] {
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const range = (step: number) => {
    const first = Math.floor(min / step);
    return { first, last: Math.max(first + 1, Math.ceil(max / step)) };
  };
  const step =
    CLOCK_STEPS.find((item) => range(item).last - range(item).first <= 5) ??
    CLOCK_STEPS[CLOCK_STEPS.length - 1];
  const { first, last } = range(step);
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
}

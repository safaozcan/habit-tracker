import { round, type Bucket, type Series } from './charts';
import { addDays } from './dates';

/** Hızın hesaplandığı gün sayısı */
const PACE_DAYS = 90;
/** Bundan kısa takipte tahmin yapılmaz. */
const MIN_DAYS = 14;
/** Bundan uzak bir bitiş anlamlı değildir: 10 yıl */
const MAX_DAYS = 3650;

const DAY_MS = 86_400_000;
const daysBetween = (start: string, end: string) =>
  Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS);

export const getSum = (series: Series) =>
  round(Object.values(series).reduce((sum, value) => sum + value, 0));

export type Progress = {
  total: number;
  /** 0-1 */
  ratio: number;
  /** Hedefe ulaşılan gün */
  reached: string | null;
  /** Bu hızla ulaşılacak gün; hesaplanamıyorsa null */
  finish: string | null;
};

/** @param series Bütün birikim, eskiden yeniye */
export function getProgress(series: Series, goal: number, today: string): Progress {
  const total = getSum(series);
  if (total >= goal) {
    let sum = 0;
    const reached = Object.keys(series).find((day) => {
      sum = round(sum + series[day]);
      return sum >= goal;
    });
    return { total, ratio: 1, reached: reached ?? null, finish: null };
  }
  const progress = { total, ratio: total / goal, reached: null, finish: null };
  const [first] = Object.keys(series);
  if (!first) return progress;
  const paceStart = addDays(today, 1 - PACE_DAYS);
  const start = first > paceStart ? first : paceStart;
  const days = daysBetween(start, today) + 1;
  const recent = getSum(
    Object.fromEntries(Object.entries(series).filter(([day]) => day >= start && day <= today)),
  );
  if (days < MIN_DAYS || recent <= 0) return progress;
  const left = Math.ceil((goal - total) / (recent / days));
  return left > MAX_DAYS ? progress : { ...progress, finish: addDays(today, left) };
}

/** Her dilimin sonunda biriken toplam; ilk birikimden önceki ve henüz gelmemiş dilimler yoktur. */
export function getGrowth(
  series: Series,
  buckets: Bucket[],
  today: string,
): { index: number; name: string; value: number }[] {
  return buckets.flatMap(({ start, end, name }, index) => {
    if (start > today) return [];
    const value = getSum(
      Object.fromEntries(Object.entries(series).filter(([day]) => day <= end)),
    );
    return value > 0 ? [{ index, name, value }] : [];
  });
}

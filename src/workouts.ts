import { getAmountSeries, round, type Series } from './charts';
import { muscleOf, type CustomMuscles, type MuscleId } from './muscles';
import { monthRange, yearRange } from './stats';
import type { Habit } from './storage';
import type { Item, Row } from './templates';

/** Hareket girilmiş bir günün antrenmanı */
export type Workout = { day: string; type?: string; exercises: { name: string; sets: Row[] }[] };

type Range = [start: string, end: string];

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Seçili dönem ve kıyaslanacağı önceki dönem. Dönem sürüyorsa öncekinin de aynı günlerine bakılır;
 * önceki ay daha kısaysa onun son gününde durulur.
 */
export function getPeriods(
  year: number,
  month: number | null,
  today: string,
): { current: Range; previous: Range } {
  const [start, end] = month === null ? yearRange(year) : monthRange(year, month);
  const [lastStart, lastEnd] =
    month === null
      ? yearRange(year - 1)
      : month === 0
        ? monthRange(year - 1, 11)
        : monthRange(year, month - 1);
  if (today < start || today >= end) return { current: [start, end], previous: [lastStart, lastEnd] };
  const monthKey = month === null ? `${year - 1}-${today.slice(5, 7)}` : lastStart.slice(0, 7);
  const [, monthEnd] = monthRange(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5)) - 1);
  const day = Math.min(Number(today.slice(8)), Number(monthEnd.slice(8)));
  return { current: [start, today], previous: [lastStart, `${monthKey}-${pad(day)}`] };
}

/** Aralıktaki antrenmanlar, eskiden yeniye */
export function getWorkouts(habit: Habit, start = '', end = '9999'): Workout[] {
  return Object.entries(habit.details ?? {})
    .filter(([day, { template }]) => template === 'strength' && day >= start && day <= end)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .flatMap(([day, { values }]) => {
      const items = (values.exercises as Item[] | undefined) ?? [];
      if (items.length === 0) return [];
      // Aynı hareket bir günde iki kez girildiyse setleri birleşir.
      const byName = new Map<string, Row[]>();
      for (const item of items) {
        byName.set(item.name, [...(byName.get(item.name) ?? []), ...(item.sets as Row[])]);
      }
      return [
        {
          day,
          type: typeof values.type === 'string' ? values.type : undefined,
          exercises: [...byName].map(([name, sets]) => ({ name, sets })),
        },
      ];
    });
}

const setsOf = (workouts: Workout[]) =>
  workouts.flatMap(({ exercises }) => exercises.flatMap(({ sets }) => sets));

const volumeOf = (sets: Row[]) =>
  round(sets.reduce((sum, { reps, weight = 0 }) => sum + reps * weight, 0));

export type Totals = { volume: number; workouts: number; sets: number; reps: number };

/** Dönemin toplamları. Hareketsiz girilmiş eski kilo toplamları da ağırlığa ve antrenmana sayılır. */
export function getTotals(habit: Habit, start: string, end: string): Totals {
  const amounts = getAmountSeries(habit, start, end);
  const workouts = getWorkouts(habit, start, end);
  const sets = setsOf(workouts);
  return {
    volume: round(Object.values(amounts).reduce((sum, value) => sum + value, 0)),
    workouts: new Set([...Object.keys(amounts), ...workouts.map(({ day }) => day)]).size,
    sets: sets.length,
    reps: sets.reduce((sum, { reps }) => sum + reps, 0),
  };
}

/** Yüzde değişim; önceki dönemde değer yoksa null */
export function getChange(current: number, previous: number): number | null {
  return previous > 0 ? Math.round((current / previous - 1) * 100) : null;
}

/** Tahmin bundan çok tekrarlı setlerde güvenilmez. */
const MAX_ESTIMATE_REPS = 12;

/** Setten tahmini tek tekrar en fazla ağırlığı (Epley); hesaplanamıyorsa null */
export function estimateMax({ reps, weight }: Row): number | null {
  if (!weight || reps > MAX_ESTIMATE_REPS) return null;
  return reps === 1 ? weight : Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/** weight: en ağır set, max: tahmini 1RM, volume: toplam ağırlık, reps: bir sette en çok tekrar */
export type Measure = 'weight' | 'max' | 'volume' | 'reps';

const measureSets: Record<Measure, (sets: Row[]) => number> = {
  weight: (sets) => Math.max(0, ...sets.map(({ weight = 0 }) => weight)),
  max: (sets) => Math.max(0, ...sets.map((row) => estimateMax(row) ?? 0)),
  volume: volumeOf,
  reps: (sets) => Math.max(0, ...sets.map(({ reps }) => reps)),
};

/** Hareketin günlük değerleri */
export function getExerciseSeries(workouts: Workout[], name: string, measure: Measure): Series {
  return Object.fromEntries(
    workouts.flatMap(({ day, exercises }) => {
      const exercise = exercises.find((item) => item.name === name);
      const value = exercise ? measureSets[measure](exercise.sets) : 0;
      return value > 0 ? [[day, value]] : [];
    }),
  );
}

/** Harekette gösterilebilecek ölçüler. Hiç ağırlık girilmediyse yalnızca tekrar kalır. */
export function getMeasures(workouts: Workout[], name: string): Measure[] {
  const available = (['weight', 'max', 'volume'] as const).filter(
    (measure) => Object.keys(getExerciseSeries(workouts, name, measure)).length > 0,
  );
  return available.length > 0 ? available : ['reps'];
}

/** Hareket adları, en çok antrenmanda yapılandan başlayarak */
export function getExerciseNames(workouts: Workout[]): string[] {
  const counts = new Map<string, number>();
  for (const { exercises } of workouts) {
    for (const { name } of exercises) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].sort(([, a], [, b]) => b - a).map(([name]) => name);
}

export type ExerciseRecord = { name: string; day: string; reps: number; weight?: number };

/** Her hareketin en ağır seti; eşitlikte çok tekrarlı olan, o da eşitse ilk yapılan. Sık yapılan önce. */
export function getRecords(workouts: Workout[]): ExerciseRecord[] {
  const best = new Map<string, ExerciseRecord>();
  for (const { day, exercises } of workouts) {
    for (const { name, sets } of exercises) {
      for (const { reps, weight } of sets) {
        const old = best.get(name);
        const difference = (weight ?? 0) - (old?.weight ?? 0);
        if (!old || difference > 0 || (difference === 0 && reps > old.reps)) {
          best.set(name, { name, day, reps, weight });
        }
      }
    }
  }
  return getExerciseNames(workouts).flatMap((name) => best.get(name) ?? []);
}

/** Kas grubu başına set sayısı; grubu seçilmemiş hareketler "other" sayılır. */
export function getMuscleSets(
  workouts: Workout[],
  custom?: CustomMuscles,
): Partial<Record<MuscleId, number>> {
  const counts: Partial<Record<MuscleId, number>> = {};
  for (const { exercises } of workouts) {
    for (const { name, sets } of exercises) {
      const muscle = muscleOf(name, custom) ?? 'other';
      counts[muscle] = (counts[muscle] ?? 0) + sets.length;
    }
  }
  return counts;
}

/** Türü girilmiş antrenmanların sayısı, çoktan aza */
export function getTypeCounts(workouts: Workout[]): { name: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const { type } of workouts) if (type) counts.set(type, (counts.get(type) ?? 0) + 1);
  return [...counts].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

export type Comparison = {
  type: string;
  day: string;
  previousDay: string;
  /** weighted değilse değerler tekrar sayısıdır. */
  exercises: { name: string; weighted: boolean; value: number; previous: number }[];
};

/** Son türlü antrenman ile aynı türdeki öncekinin, ikisinde de yapılan hareketleri; yoksa null */
export function compareLastSameType(workouts: Workout[]): Comparison | null {
  const typed = workouts.filter(({ type }) => type);
  const last = typed[typed.length - 1];
  const same = typed.filter(({ day, type }) => type === last.type && day < last.day);
  const previous = same[same.length - 1];
  if (!last?.type || !previous) return null;
  const exercises = last.exercises.flatMap(({ name, sets }) => {
    const before = previous.exercises.find((item) => item.name === name);
    if (!before) return [];
    const [volume, oldVolume] = [volumeOf(sets), volumeOf(before.sets)];
    const weighted = volume > 0 && oldVolume > 0;
    const reps = (rows: Row[]) => rows.reduce((sum, row) => sum + row.reps, 0);
    return [
      {
        name,
        weighted,
        value: weighted ? volume : reps(sets),
        previous: weighted ? oldVolume : reps(before.sets),
      },
    ];
  });
  if (exercises.length === 0) return null;
  return { type: last.type, day: last.day, previousDay: previous.day, exercises };
}

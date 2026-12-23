import { getMonthWeeks, getRangeTicks } from '../charts';
import { makeHabit } from '../testHabit';
import type { Item, Row } from '../templates';
import {
  compareLastSameType,
  estimateMax,
  getChange,
  getExerciseSeries,
  getMeasures,
  getMuscleSets,
  getPeriods,
  getRecords,
  getTotals,
  getTypeCounts,
  getWorkouts,
} from '../workouts';

const item = (name: string, ...sets: [reps: number, weight?: number][]): Item => ({
  name,
  sets: sets.map(([reps, weight]): Row => (weight === undefined ? { reps } : { reps, weight })),
});

function gym(days: Record<string, { type?: string; exercises: Item[] }>) {
  const volume = (items: Item[]) =>
    items.flatMap(({ sets }) => sets as { reps: number; weight?: number }[])
      .reduce((sum, { reps, weight = 0 }) => sum + reps * weight, 0);
  return makeHabit({
    template: 'strength',
    unit: 'kg',
    done: Object.fromEntries(Object.entries(days).map(([day, { exercises }]) => [day, volume(exercises)])),
    details: Object.fromEntries(
      Object.entries(days).map(([day, { type, exercises }]) => [
        day,
        { template: 'strength' as const, values: { ...(type && { type }), exercises } },
      ]),
    ),
  });
}

describe('kıyas dönemi', () => {
  it('süren ay önceki ayın aynı günleriyle kıyaslanır', () => {
    expect(getPeriods(2026, 11, '2026-12-23')).toEqual({
      current: ['2026-12-01', '2026-12-23'],
      previous: ['2026-11-01', '2026-11-23'],
    });
  });
  it('önceki ay kısaysa son gününde durur', () => {
    expect(getPeriods(2026, 2, '2026-03-30').previous).toEqual(['2026-02-01', '2026-02-28']);
    expect(getPeriods(2026, 2, '2026-03-31').previous).toEqual(['2026-02-01', '2026-02-28']);
  });
  it('biten ay ve Ocak: önceki ayın tamamı', () => {
    expect(getPeriods(2026, 0, '2026-12-23').previous).toEqual(['2025-12-01', '2025-12-31']);
  });
  it('29 Şubatta geçen yıl 28 Şubatta biter', () => {
    expect(getPeriods(2028, null, '2028-02-29').previous).toEqual(['2027-01-01', '2027-02-28']);
  });
});

test('tahmini 1RM', () => {
  expect(estimateMax({ reps: 5, weight: 80 })).toBe(93.3);
  expect(estimateMax({ reps: 1, weight: 100 })).toBe(100);
  expect(estimateMax({ reps: 12, weight: 50 })).toBe(70);
  expect(estimateMax({ reps: 13, weight: 50 })).toBeNull();
  expect(estimateMax({ reps: 5 })).toBeNull();
});

test('toplamlar; hareketsiz eski kayıt ağırlığa ve antrenmana sayılır', () => {
  const habit = gym({
    '2026-12-01': { exercises: [item('Squat', [5, 100], [5, 100])] },
    '2026-12-02': { exercises: [item('Pull-up', [8], [7])] },
  });
  habit.done['2026-12-03'] = 4000;
  expect(getTotals(habit, '2026-12-01', '2026-12-31')).toEqual({ volume: 5000, workouts: 3, sets: 4, reps: 25 });
  expect(getChange(5000, 4000)).toBe(25);
  expect(getChange(5000, 0)).toBeNull();
});

test('kilosuz harekette yalnızca tekrar ölçülür', () => {
  const workouts = getWorkouts(gym({ '2026-12-02': { exercises: [item('Pull-up', [8], [9])] } }));
  expect(getMeasures(workouts, 'Pull-up')).toEqual(['reps']);
  expect(getExerciseSeries(workouts, 'Pull-up', 'reps')).toEqual({ '2026-12-02': 9 });
});

test('aynı gün iki kez girilen hareket tek noktada birleşir', () => {
  const workouts = getWorkouts(
    gym({ '2026-12-02': { exercises: [item('Squat', [5, 100]), item('Squat', [5, 80])] } }),
  );
  expect(getExerciseSeries(workouts, 'Squat', 'volume')).toEqual({ '2026-12-02': 900 });
  expect(getExerciseSeries(workouts, 'Squat', 'weight')).toEqual({ '2026-12-02': 100 });
});

test('rekor en ağır settir; eşitlikte çok tekrar, o da eşitse ilk gün', () => {
  const workouts = getWorkouts(
    gym({
      '2026-12-01': { exercises: [item('Squat', [3, 100], [8, 90])] },
      '2026-12-05': { exercises: [item('Squat', [5, 100]), item('Pull-up', [9])] },
      '2026-12-09': { exercises: [item('Squat', [5, 100])] },
    }),
  );
  expect(getRecords(workouts)).toEqual([
    { name: 'Squat', day: '2026-12-05', reps: 5, weight: 100 },
    { name: 'Pull-up', day: '2026-12-05', reps: 9, weight: undefined },
  ]);
});

test('kas grupları ve türler', () => {
  const workouts = getWorkouts(
    gym({
      '2026-12-01': { type: 'Pull', exercises: [item('Deadlift', [5, 100]), item('Kürek', [8, 40], [8, 40])] },
      '2026-12-03': { exercises: [item('Bilinmeyen', [8, 40])] },
    }),
  );
  expect(getMuscleSets(workouts, { kurek: 'back' })).toEqual({ back: 3, other: 1 });
  expect(getTypeCounts(workouts)).toEqual([{ name: 'Pull', value: 1 }]);
  expect(compareLastSameType(workouts)).toBeNull();
});

test('son antrenman aynı türdeki öncekiyle ortak hareketlerde kıyaslanır', () => {
  const workouts = getWorkouts(
    gym({
      '2026-12-01': { type: 'Push', exercises: [item('Dips', [8]), item('Bench Press', [5, 80])] },
      '2026-12-03': { type: 'Pull', exercises: [item('Deadlift', [5, 100])] },
      '2026-12-05': { type: 'Push', exercises: [item('Bench Press', [5, 90]), item('Dips', [10]), item('Squat', [1, 1])] },
    }),
  );
  expect(compareLastSameType(workouts)).toEqual({
    type: 'Push',
    day: '2026-12-05',
    previousDay: '2026-12-01',
    exercises: [
      { name: 'Bench Press', weighted: true, value: 450, previous: 400 },
      { name: 'Dips', weighted: false, value: 10, previous: 8 },
    ],
  });
});

test('ayın haftaları ay sınırında kesilir', () => {
  expect(getMonthWeeks(2026, 11).map(({ axis }) => axis)).toEqual(['1–6', '7–13', '14–20', '21–27', '28–31']);
});

test('eksen aralığı değerleri kapsar', () => {
  expect(getRangeTicks(88.7, 95)).toEqual([85, 90, 95]);
  expect(getRangeTicks(100, 100)).toEqual([95, 100, 105]);
  expect(getRangeTicks(5, 5)).toEqual([4, 5, 6]);
});

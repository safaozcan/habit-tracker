import {
  getBest,
  getBestWeek,
  getFastest,
  getLastPair,
  getMainMetric,
  getMoves,
  getMoveTotals,
  getMoveTypes,
  getPaceTicks,
  hasKm,
} from '../moves';
import { formatTime, type Details } from '../templates';
import { makeHabit } from '../testHabit';

type Values = { distance?: number; duration?: number; type?: string };

function runs(days: Record<string, Values>, unit = 'km') {
  return makeHabit({
    template: 'run',
    unit,
    done: Object.fromEntries(Object.entries(days).map(([day, { distance = 0 }]) => [day, distance])),
    details: Object.fromEntries(
      Object.entries(days).map(([day, values]): [string, Details] => [
        day,
        { template: 'run', values: values as Details['values'] },
      ]),
    ),
  });
}

test('detaysız eski gün mesafeye sayılır, tempoyu etkilemez', () => {
  const habit = runs({ '2026-12-01': { distance: 5, duration: 30 }, '2026-12-03': { distance: 10 } });
  habit.done['2026-12-05'] = 4;
  expect(getMoveTotals(getMoves(habit))).toEqual({ count: 3, distance: 19, duration: 30, steps: 0, pace: 6 });
});

test('miktarsız işaretlenen gün koşu sayılmaz', () => {
  expect(getMoves(makeHabit({ template: 'run', unit: 'km', done: { '2026-12-01': 0 } }))).toEqual([]);
});

test('en hızlı koşu mesafe sınırına göre, sınır dahil', () => {
  const moves = getMoves(
    runs({
      '2026-12-01': { distance: 4.9, duration: 20 },
      '2026-12-02': { distance: 5, duration: 27 },
      '2026-12-03': { distance: 10, duration: 60 },
    }),
  );
  expect(getFastest(moves, 5)?.move.day).toBe('2026-12-02');
  expect(getFastest(moves, 10)?.pace).toBe(6);
  expect(getFastest(moves, 15)).toBeNull();
  expect(getBest(moves, 'distance')?.day).toBe('2026-12-03');
  expect(getBest(moves, 'steps')).toBeNull();
});

test('en çok koşulan hafta ay sınırını aşar', () => {
  const moves = getMoves(
    runs({ '2026-11-30': { distance: 6 }, '2026-12-02': { distance: 7 }, '2026-12-08': { distance: 12 } }),
  );
  expect(getBestWeek(moves)).toEqual({ start: '2026-11-30', end: '2026-12-06', distance: 13 });
  expect(getBestWeek([])).toBeNull();
});

test('türler ve aynı türdeki son iki koşu', () => {
  const moves = getMoves(
    runs({
      '2026-12-01': { distance: 5, type: 'Rahat' },
      '2026-12-03': { distance: 10, type: 'Uzun' },
      '2026-12-05': { distance: 6, type: 'Rahat' },
      '2026-12-07': { distance: 3 },
    }),
  );
  expect(getMoveTypes(moves, 'distance')).toEqual([{ name: 'Rahat', value: 11 }, { name: 'Uzun', value: 10 }]);
  expect(getLastPair(moves)).toMatchObject({ last: { day: '2026-12-05' }, previous: { day: '2026-12-01' } });
  expect(getLastPair(moves.slice(1))).toBeNull();
  expect(getLastPair([])).toBeNull();
});

test('yürüyüşün ana ölçüsü birimdir', () => {
  const walk = makeHabit({
    template: 'walk',
    unit: 'step',
    done: { '2026-12-01': 9000, '2026-12-02': 5000 },
    details: { '2026-12-01': { template: 'walk', values: { steps: 9000, distance: 6, duration: 72 } } },
  });
  expect(getMainMetric(walk)).toBe('steps');
  expect(hasKm(walk)).toBe(true);
  expect(getMoveTotals(getMoves(walk))).toEqual({ count: 2, steps: 14000, distance: 6, duration: 72, pace: 12 });
});

test('birimi km olmayan koşuda mesafe sınırı ve tempo kullanılmaz', () => {
  expect(hasKm(runs({}, 'meter'))).toBe(false);
});

test('tempo ekseni', () => {
  expect(getPaceTicks([5.35, 6]).map(formatTime)).toEqual(['5:20', '5:30', '5:40', '5:50', '6:00']);
  expect(getPaceTicks([6]).length).toBe(2);
  expect(getPaceTicks([4, 400]).length).toBeLessThanOrEqual(8);
});

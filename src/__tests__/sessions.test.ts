import { formatDuration } from '../duration';
import {
  getBestMonth,
  getBestWeek,
  getMoods,
  getSessionGroups,
  getSessions,
  getSessionTotals,
} from '../sessions';
import type { Values } from '../templates';
import { makeHabit } from '../testHabit';

const KEYS = { group: 'subject', rating: 'focus' };

function study(days: Record<string, Values>, unit = 'minute') {
  return makeHabit({
    template: 'study',
    unit,
    done: Object.fromEntries(
      Object.entries(days).map(([day, { duration }]) => [day, Number(duration)]),
    ),
    details: Object.fromEntries(
      Object.entries(days).map(([day, values]) => [day, { template: 'study' as const, values }]),
    ),
  });
}

test('detaysız eski miktar süreye sayılır, verimi etkilemez', () => {
  const habit = study({ '2026-12-01': { duration: 40, subject: 'Matematik', focus: 4 } });
  habit.done['2026-12-03'] = 20;
  expect(getSessionTotals(getSessions(habit, KEYS))).toEqual({
    count: 2,
    minutes: 60,
    average: 30,
    rating: 4,
  });
});

test('hedefin altında kalan gün de sayılır, miktarsız işaret sayılmaz', () => {
  const habit = makeHabit({
    template: 'study',
    unit: 'minute',
    done: { '2026-12-01': 0 },
    partial: { '2026-12-02': 15 },
  });
  expect(getSessions(habit, KEYS).map(({ day }) => day)).toEqual(['2026-12-02']);
});

test('saat birimi dakikaya çevrilir', () => {
  const habit = study({ '2026-12-01': { duration: 1.5 } }, 'hour');
  expect(getSessions(habit, KEYS)[0].minutes).toBe(90);
});

test('kayıt yokken toplamlar boştur', () => {
  expect(getSessionTotals([])).toEqual({ count: 0, minutes: 0, average: 0, rating: null });
  expect(getBestWeek({})).toBeNull();
  expect(getBestMonth({})).toBeNull();
});

test('en yoğun hafta ay sınırını aşar, ay son gününe kadardır', () => {
  const series = { '2026-01-31': 30, '2026-02-01': 40, '2026-02-10': 60 };
  expect(getBestWeek(series)).toEqual({ start: '2026-01-26', end: '2026-02-01', value: 70 });
  expect(getBestMonth(series)).toEqual({ start: '2026-02-01', end: '2026-02-28', value: 100 });
});

test('konular son çalışılandan eskiye, verimi girilmemişse boş', () => {
  const sessions = getSessions(
    study({
      '2026-12-01': { duration: 30, subject: 'Fizik' },
      '2026-12-02': { duration: 20, subject: 'Gitar', focus: 5 },
      '2026-12-04': { duration: 25, subject: 'Gitar', focus: 4 },
      '2026-12-05': { duration: 10 },
    }),
    KEYS,
  );
  expect(getSessionGroups(sessions)).toEqual([
    { name: 'Gitar', minutes: 45, last: '2026-12-04', rating: 4.5 },
    { name: 'Fizik', minutes: 30, last: '2026-12-01', rating: null },
  ]);
});

test('süre yazımı', () => {
  expect([0, 45, 59.6, 120, 289].map(formatDuration)).toEqual(['0 dk', '45 dk', '1 sa', '2 sa', '4 sa 49 dk']);
});

test('ruh hâli değişimi yalnızca iki puanı da girilen günlerden', () => {
  const day = { minutes: 10, day: '2026-12-01' };
  const sessions = [
    { ...day, group: 'Nefes', before: 2, rating: 4 },
    { ...day, before: 3, rating: 3 },
    { ...day, group: 'Rehberli', rating: 5 },
    { ...day, group: 'Nefes', before: 1, rating: 5 },
  ];
  expect(getMoods(sessions)).toEqual([
    { name: null, count: 3, before: 2, after: 4 },
    { name: 'Nefes', count: 2, before: 1.5, after: 4.5 },
  ]);
  expect(getMoods([])).toEqual([]);
});

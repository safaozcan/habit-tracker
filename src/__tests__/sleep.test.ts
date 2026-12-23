import {
  formatClock,
  getAverage,
  getBedSpread,
  getClockTicks,
  getExtreme,
  getNights,
  getQualityByHours,
} from '../sleep';
import type { Values } from '../templates';
import { makeHabit } from '../testHabit';

function sleep(days: Record<string, Values>) {
  return makeHabit({
    template: 'sleep',
    unit: 'hour',
    done: Object.fromEntries(Object.entries(days).map(([day, { hours }]) => [day, Number(hours ?? 0)])),
    details: Object.fromEntries(
      Object.entries(days).map(([day, values]) => [day, { template: 'sleep' as const, values }]),
    ),
  });
}

test('gece yarısının iki yanındaki yatışların ortalaması doğru', () => {
  const nights = getNights(
    sleep({
      '2026-12-01': { bed: '23:30', wake: '07:00', hours: 7.5 },
      '2026-12-02': { bed: '00:30', wake: '08:00', hours: 7.5 },
      '2026-12-03': { bed: '00:00', wake: '07:30', hours: 7.5 },
    }),
  );
  expect(formatClock(getAverage(nights, 'bed')!)).toBe('00:00');
  expect(formatClock(getAverage(nights, 'wake')!)).toBe('07:30');
  expect(getBedSpread(nights)).toBe(20);
  expect(getBedSpread(nights.slice(1))).toBeNull();
  expect(getExtreme(nights, 'bed', -1)?.day).toBe('2026-12-01');
});

test('öğleni aşan uykuda kalkış yatıştan sonradır', () => {
  const [night] = getNights(sleep({ '2026-12-01': { bed: '08:00', wake: '15:00', hours: 7 } }));
  expect(night.wake! - night.bed!).toBe(420);
  expect(formatClock(night.wake!)).toBe('15:00');
});

test('yalnızca süresi ya da kalitesi olan geceler', () => {
  const habit = sleep({ '2026-12-02': { quality: 3 } });
  habit.done['2026-12-01'] = 8;
  const nights = getNights(habit);
  expect(nights).toHaveLength(2);
  expect(getAverage(nights, 'hours')).toBe(8);
  expect(getAverage(nights, 'bed')).toBeNull();
  expect(getExtreme(nights, 'bed', 1)).toBeNull();
});

test('süreye göre kalite, sınırlar alttakine dahil', () => {
  const nights = getNights(
    sleep({
      '2026-12-01': { hours: 7, quality: 4 },
      '2026-12-02': { hours: 7.9, quality: 5 },
      '2026-12-03': { hours: 5, quality: 1 },
      '2026-12-04': { hours: 9 },
    }),
  );
  expect(getQualityByHours(nights)).toEqual([
    { from: 0, to: 6, quality: 1 },
    { from: 7, to: 8, quality: 4.5 },
  ]);
});

test('saat ekseni', () => {
  expect(getClockTicks([690, 1140]).map(formatClock)).toEqual(['22:00', '00:00', '02:00', '04:00', '06:00', '08:00']);
  expect(getClockTicks([700]).map(formatClock)).toEqual(['23:30', '23:45']);
});

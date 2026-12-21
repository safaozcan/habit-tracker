import { firstDay, getHabitStats, getOverallPercent, getPercent, hasHistory, lastDay } from '../stats';
import { doneOn, makeHabit } from '../testHabit';

const TODAY = '2026-12-21';
const DECEMBER = ['2026-12-01', '2026-12-31'] as const;

describe('takip aralığı', () => {
  test('eklenmeden önceki kayıt takibi öne çeker', () => {
    const habit = makeHabit({ createdOn: '2026-12-10', done: doneOn('2026-12-05') });
    expect(firstDay(habit)).toBe('2026-12-05');
  });

  test('silindiği gün yalnızca yapıldıysa sayılır', () => {
    const deletedOn = '2026-12-15';
    expect(lastDay(makeHabit({ deletedOn }), TODAY)).toBe('2026-12-14');
    expect(lastDay(makeHabit({ deletedOn, done: doneOn(deletedOn) }), TODAY)).toBe(deletedOn);
  });

  test('eklendiği gün yapılmadan silinenin geçmişi yoktur', () => {
    expect(hasHistory(makeHabit({ createdOn: TODAY, deletedOn: TODAY }), TODAY)).toBe(false);
  });
});

describe('dönem özeti', () => {
  test('hedef yalnızca bugüne kadarki günlere göredir', () => {
    expect(getHabitStats(makeHabit(), ...DECEMBER, TODAY)?.planned).toBe(21);
    expect(getHabitStats(makeHabit({ weeklyTarget: 3 }), ...DECEMBER, TODAY)?.planned).toBe(9);
  });

  test('ay ortasında eklenen, eklendiği günden sayılır', () => {
    const habit = makeHabit({ createdOn: '2026-12-15', done: doneOn('2026-12-15') });
    expect(getHabitStats(habit, ...DECEMBER, TODAY)).toEqual({ count: 1, total: 0, planned: 7 });
  });

  test('ay ortasında silinen, silinene kadar sayılır', () => {
    const habit = makeHabit({ deletedOn: '2026-12-08' });
    expect(getHabitStats(habit, ...DECEMBER, TODAY)?.planned).toBe(7);
  });

  test('takip edilmeyen dönemde null', () => {
    expect(getHabitStats(makeHabit(), '2025-12-01', '2025-12-31', TODAY)).toBeNull();
    expect(getHabitStats(makeHabit(), '2027-01-01', '2027-01-31', TODAY)).toBeNull();
  });

  test('ondalıklı miktarlar yuvarlanarak toplanır', () => {
    const habit = makeHabit({ done: { '2026-12-01': 0.1, '2026-12-02': 0.2, '2026-11-30': 5 } });
    expect(getHabitStats(habit, ...DECEMBER, TODAY)?.total).toBe(0.3);
  });
});

describe('yüzde', () => {
  test('aşağı yuvarlanır ve 100 ile sınırlıdır', () => {
    expect(getPercent({ count: 199, total: 0, planned: 200 })).toBe(99);
    expect(getPercent({ count: 9, total: 0, planned: 3 })).toBe(100);
  });

  test('bir alışkanlıktaki fazlalık diğerinin eksiğini kapatmaz', () => {
    const over = { count: 10, total: 0, planned: 5 };
    const none = { count: 0, total: 0, planned: 5 };
    expect(getOverallPercent([over, none])).toBe(50);
    expect(getOverallPercent([])).toBe(0);
  });
});

import { getLongestStreak } from '../charts';
import { changeGoal, formatWeekdays, isExpected } from '../goals';
import { getDayHabits, getDayRates } from '../periodSummary';
import { getHabitStats, getStreak, getWeeklyStreak } from '../stats';
import { doneOn, makeHabit } from '../testHabit';

// 21 Aralık 2026 Pazartesi'dir. Hedef: Pazartesi, Çarşamba, Cuma
const TODAY = '2026-12-21';
const gym = makeHabit({ weeklyTarget: 3, weekdays: [0, 2, 4], createdOn: '2026-12-01' });
const DONE = doneOn('2026-12-14', '2026-12-16', '2026-12-18');

test('yalnızca seçilen günler beklenir', () => {
  expect(isExpected(gym, '2026-12-21')).toBe(true);
  expect(isExpected(gym, '2026-12-22')).toBe(false);
  expect(isExpected(makeHabit({ weeklyTarget: 3 }), '2026-12-22')).toBe(true);
});

test('hedef, dönemdeki seçili günlerin sayısıdır', () => {
  // 2, 4, 7, 9, 11, 14, 16, 18, 21 Aralık
  expect(getHabitStats(gym, '2026-12-01', '2026-12-31', TODAY)?.planned).toBe(9);
});

test('planlı günü ve kaydı olmayan dönem özete girmez', () => {
  const added = { ...gym, createdOn: '2026-12-19' };
  expect(getHabitStats(added, '2026-12-01', '2026-12-31', '2026-12-20')).toBeNull();
  const extra = { ...added, done: doneOn('2026-12-20') };
  expect(getHabitStats(extra, '2026-12-01', '2026-12-31', '2026-12-20')).toMatchObject({
    count: 1,
    planned: 1,
  });
});

describe('günlük seri', () => {
  test('plansız günler seriyi bozmaz', () => {
    expect(getStreak({ ...gym, done: DONE }, TODAY)).toBe(3);
    expect(getStreak({ ...gym, done: { ...DONE, [TODAY]: 0 } }, TODAY)).toBe(4);
  });

  test('atlanan planlı gün bozar', () => {
    expect(getStreak({ ...gym, done: doneOn('2026-12-14', '2026-12-18') }, TODAY)).toBe(1);
  });

  test('plansız günde yapılan da sayılır', () => {
    expect(getStreak({ ...gym, done: { ...DONE, '2026-12-19': 0 } }, TODAY)).toBe(4);
  });

  test('hiç kayıt yoksa 0', () => {
    expect(getStreak(gym, TODAY)).toBe(0);
  });

  test('en uzun seri de aynı kurala uyar', () => {
    const done = { ...DONE, ...doneOn('2026-12-07') };
    expect(getLongestStreak({ ...gym, done }, '2026-12-01', '2026-12-31', TODAY)).toBe(3);
  });
});

test('haftalık seride başka günde telafi sayılır', () => {
  const done = doneOn('2026-12-14', '2026-12-17', '2026-12-18');
  expect(getWeeklyStreak({ ...gym, done }, TODAY)).toBe(1);
});

test('gün özetinde plansız gün takip sayılmaz, yapıldıysa sayılır', () => {
  const habit = { ...gym, done: doneOn('2026-12-19') };
  const rates = getDayRates([habit], '2026-12-18', '2026-12-20', TODAY);
  expect(rates.map(({ done, tracked }) => [done, tracked])).toEqual([[0, 1], [1, 1], [0, 0]]);
  expect(getDayHabits([habit], '2026-12-20', TODAY)).toEqual({ done: [], missed: [] });
});

test('gün seçimine geçmek eski haftaları değiştirmez', () => {
  const changed = changeGoal(
    makeHabit({ weeklyTarget: 3 }),
    { weeklyTarget: 3, weekdays: [0, 2, 4] },
    TODAY,
  );
  expect(isExpected(changed, '2026-12-20')).toBe(true);
  expect(isExpected(changed, '2026-12-22')).toBe(false);
});

test('günler kısaca yazılır', () => {
  expect(formatWeekdays([0, 2, 4])).toBe('Pzt, Çar, Cum');
  expect(formatWeekdays([0, 1, 2, 3, 4])).toBe('Hafta içi');
  expect(formatWeekdays([5, 6])).toBe('Hafta sonu');
});

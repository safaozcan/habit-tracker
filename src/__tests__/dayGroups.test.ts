import { getDayStatus, groupByDay } from '../dayGroups';
import { changeGoal } from '../goals';
import type { Habit } from '../storage';
import { doneOn, makeHabit } from '../testHabit';

// 21 Aralık 2026 Pazartesi, 22'si Salı'dır.
const MONDAY = '2026-12-21';
const TUESDAY = '2026-12-22';
const gym = makeHabit({ weeklyTarget: 2, weekdays: [0, 2] });

const groupOf = (habit: Habit, day: string) =>
  Object.entries(groupByDay([habit], day)).find(([, items]) => items.length > 0)?.[0];

test('belirli günlü alışkanlık yalnızca o günlerin kartlarında çıkar', () => {
  expect(groupOf(gym, MONDAY)).toBe('planned');
  expect(groupOf(gym, TUESDAY)).toBe('otherDays');
});

test('haftada kaç gün hedefi her gün çıkar', () => {
  expect(groupOf(makeHabit({ weeklyTarget: 2 }), TUESDAY)).toBe('planned');
});

test('planda olmayan günde kaydı varsa kartı görünür', () => {
  expect(groupOf({ ...gym, done: doneOn(TUESDAY) }, TUESDAY)).toBe('planned');
  expect(groupOf({ ...gym, partial: { [TUESDAY]: 3 } }, TUESDAY)).toBe('planned');
});

test('ara verilen, yalnızca planlı gününde ara verilenlerde çıkar', () => {
  const paused = { ...gym, pauses: [{ from: MONDAY }] };
  expect(groupOf(paused, MONDAY)).toBe('paused');
  expect(groupOf(paused, TUESDAY)).toBe('otherDays');
});

test('eski günlerde o günkü hedefe bakılır, başlamamış olan çıkmaz', () => {
  const changed = changeGoal(makeHabit(), { weeklyTarget: 1, weekdays: [1] }, MONDAY);
  expect(groupOf(changed, '2026-12-20')).toBe('planned');
  expect(groupOf(changed, MONDAY)).toBe('otherDays');
  expect(groupOf({ ...gym, createdOn: TUESDAY }, MONDAY)).toBeUndefined();
});

test('günün durumu yalnızca o günün kartlarını sayar', () => {
  const habits = [makeHabit({ done: doneOn(MONDAY, TUESDAY) }), makeHabit(), gym];
  expect(getDayStatus(habits, MONDAY)).toEqual({ done: 1, total: 3 });
  expect(getDayStatus(habits, TUESDAY)).toEqual({ done: 1, total: 2 });
});

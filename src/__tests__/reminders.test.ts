import { planReminders } from '../reminders';
import { doneOn, makeHabit } from '../testHabit';

// 21 Aralık 2026 Pazartesi, 12.00
const NOW = new Date(2026, 11, 21, 12, 0);
const habit = makeHabit({ reminder: '20:00' });
const days = (habits: Parameters<typeof planReminders>[0], limit = 3) =>
  planReminders(habits, NOW, limit).map(({ day }) => day);

test('bugünden başlar, saati geçtiyse yarından', () => {
  expect(days([habit])).toEqual(['2026-12-21', '2026-12-22', '2026-12-23']);
  expect(days([{ ...habit, reminder: '09:30' }])[0]).toBe('2026-12-22');
  expect(planReminders([habit], NOW, 1)[0].date).toEqual(new Date(2026, 11, 21, 20, 0));
});

test('yapılan gün için kurulmaz', () => {
  expect(days([{ ...habit, done: doneOn('2026-12-21') }])[0]).toBe('2026-12-22');
});

test('hatırlatıcısı olmayan ve silinmiş alışkanlıkta kurulmaz', () => {
  expect(days([makeHabit(), { ...habit, deletedOn: '2026-12-20' }])).toEqual([]);
});

test('planda olmayan ve ara verilen günlerde kurulmaz', () => {
  expect(days([{ ...habit, weeklyTarget: 2, weekdays: [0, 4] }])).toEqual([
    '2026-12-21',
    '2026-12-25',
    '2026-12-28',
  ]);
  expect(days([{ ...habit, pauses: [{ from: '2026-12-22' }] }])).toEqual(['2026-12-21']);
});

test('bu haftanın hedefi tuttuysa gelecek haftaya kadar kurulmaz', () => {
  const met = { ...habit, weeklyTarget: 1, done: doneOn('2026-12-21') };
  expect(days([met])[0]).toBe('2026-12-28');
});

test('sınır aşılınca en yakın olanlar kurulur', () => {
  const early = { ...habit, id: 'early', reminder: '19:00' };
  expect(planReminders([habit, early], NOW, 3).map(({ habitId, day }) => [habitId, day])).toEqual([
    ['early', '2026-12-21'],
    [habit.id, '2026-12-21'],
    ['early', '2026-12-22'],
  ]);
});

test('kimlik, içerik değişince değişir', () => {
  const [a] = planReminders([habit], NOW, 1);
  const [b] = planReminders([{ ...habit, name: 'Bol su iç' }], NOW, 1);
  expect(a.id).not.toBe(b.id);
});

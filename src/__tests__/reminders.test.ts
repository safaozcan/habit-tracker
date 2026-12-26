import { setLanguage } from '../i18n';
import { planReminders } from '../reminders';
import type { Habit } from '../storage';
import { doneOn, makeHabit } from '../testHabit';

// 21 Aralık 2026 Pazartesi, 12.00
const NOW = new Date(2026, 11, 21, 12, 0);
const habit = makeHabit({ reminder: '20:00' });
afterEach(() => setLanguage('tr'));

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

describe('güne göre saat', () => {
  // Pazartesi 20.00, Çarşamba 08.00
  const byDay = { ...habit, reminder: { 0: '20:00', 2: '08:00' } };

  test('yalnızca seçilen günlerde ve o günün saatinde kurulur', () => {
    expect(planReminders([byDay], NOW, 3).map(({ date }) => date)).toEqual([
      new Date(2026, 11, 21, 20, 0),
      new Date(2026, 11, 23, 8, 0),
      new Date(2026, 11, 28, 20, 0),
    ]);
    expect(days([{ ...habit, reminder: {} }])).toEqual([]);
  });

  test('seçilen gün hedefte olmasa da kurulur', () => {
    expect(days([{ ...byDay, weeklyTarget: 1, weekdays: [4] }])[0]).toBe('2026-12-21');
  });

  test('yapılan ve ara verilen günde, hedef tutunca da haftanın kalanında kurulmaz', () => {
    expect(days([{ ...byDay, done: doneOn('2026-12-21') }])[0]).toBe('2026-12-23');
    expect(days([{ ...byDay, pauses: [{ from: '2026-12-22' }] }])).toEqual(['2026-12-21']);
    const met = { ...byDay, weeklyTarget: 1, done: doneOn('2026-12-21') };
    expect(days([met])[0]).toBe('2026-12-28');
  });

  test('bir günün saati değişince yalnızca o günün kimliği değişir', () => {
    const ids = (reminder: Habit['reminder']) =>
      planReminders([{ ...habit, reminder }], NOW, 2).map(({ id }) => id);
    const before = ids(byDay.reminder);
    const after = ids({ 0: '20:00', 2: '09:00' });
    expect(after[0]).toBe(before[0]);
    expect(after[1]).not.toBe(before[1]);
  });
});

describe('dile göre hatırlatıcı', () => {
  const plan = () => planReminders([habit], NOW, 1)[0];

  test('kimlik, dil değişince değişir', () => {
    const tr = plan();
    setLanguage('en');
    expect(plan().id).not.toBe(tr.id);
  });

  test('kimlik başlığı ve gövdeyi içerir', () => {
    const reminder = plan();
    expect(reminder.id).toBe(
      `reminder|${habit.id}|${reminder.day}|20:00|${reminder.title}|${reminder.body}`,
    );
  });

  test('gövde etkin dilde yazılır', () => {
    expect(plan().body).toBe('Bugünkü adımını atmaya ne dersin?');
    setLanguage('en');
    expect(plan().body).toBe("Ready for today's step?");
  });

  test('hazır alışkanlığın başlığı etkin dildeki adı taşır', () => {
    const preset = { ...habit, presetId: 'drink-more-water', name: 'Daha çok su iç' };
    const title = () => planReminders([preset], NOW, 1)[0].title;
    const tr = title();
    setLanguage('en');
    expect(title()).not.toBe(tr);
    expect(title()).toBe(`${habit.emoji} Drink water`);
  });
});

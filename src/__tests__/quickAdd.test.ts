import { getAmountSeries } from '../charts';
import { getCardColors, getHabitColors, contrast } from '../habitColors';
import { getTheme, PALETTES } from '../palettes';
import { addAmount, completeDay, getQuickStep } from '../quickAdd';
import { getAmount, getDailyGoal, getProgress, getRemaining, rejudgeDay, setRecord } from '../records';
import { planReminders } from '../reminders';
import { getHabitStats, getStreak, getWeeklyStreak } from '../stats';
import type { Habit } from '../storage';
import { makeHabit } from '../testHabit';

const DAY = '2026-12-21';

describe('hızlı ekleme adımı', () => {
  test('seçilmediyse yalnızca bardakla ölçülende 1', () => {
    expect(getQuickStep(makeHabit({ dailyTarget: 8 }), DAY)).toBe(1);
    expect(getQuickStep(makeHabit({ dailyTarget: 20, unit: 'sayfa' }), DAY)).toBeNull();
  });

  test('seçilen adım geçerlidir, 0 kapatır', () => {
    const habit = makeHabit({ dailyTarget: 20, unit: 'sayfa', quickAdd: 10 });
    expect(getQuickStep(habit, DAY)).toBe(10);
    expect(getQuickStep({ ...habit, quickAdd: 0 }, DAY)).toBeNull();
  });

  test('günlük hedef yoksa yoktur', () => {
    expect(getQuickStep(makeHabit(), DAY)).toBeNull();
    expect(getQuickStep(makeHabit({ quickAdd: 2 }), DAY)).toBeNull();
  });

  test('geçmiş günde o günün hedefine bakılır', () => {
    const habit = makeHabit({ dailyTarget: 8, dailyTargetHistory: [{ until: '2026-12-20' }] });
    expect(getQuickStep(habit, '2026-12-20')).toBeNull();
    expect(getQuickStep(habit, DAY)).toBe(1);
  });

  test('miktar sorulmayan ve listeyle girilen türlerde yoktur', () => {
    const habit = makeHabit({ dailyTarget: 8, quickAdd: 1 });
    expect(getQuickStep({ ...habit, skipAmount: true }, DAY)).toBeNull();
    expect(getQuickStep({ ...habit, template: 'strength' }, DAY)).toBeNull();
  });
});

describe('ekleme', () => {
  test('boş günü başlatır, dolu günün üstüne ekler', () => {
    expect(addAmount(makeHabit(), DAY, 1)).toEqual({ amount: 1 });
    expect(addAmount(makeHabit({ done: { [DAY]: 0.1 } }), DAY, 0.2)).toEqual({ amount: 0.3 });
  });

  test('detay girilmiş günde diğer alanlar korunur', () => {
    const habit = makeHabit({
      template: 'reading',
      unit: 'sayfa',
      done: { [DAY]: 20 },
      details: { [DAY]: { template: 'reading', values: { pages: 20, book: 'Tutunamayanlar' } } },
    });
    expect(addAmount(habit, DAY, 10)).toEqual({
      amount: 30,
      details: { template: 'reading', values: { pages: 30, book: 'Tutunamayanlar' } },
    });
  });
});

describe('günlük hedefe doğru dolma', () => {
  const add = (habit: Habit, step: number) => setRecord(habit, DAY, addAmount(habit, DAY, step));
  const habit = makeHabit({ dailyTarget: 8, weeklyTarget: 1 });
  const three = add(habit, 3);

  test('hedefin altındaki gün yapılmış sayılmaz ama miktarı toplanır', () => {
    expect(three.done).toEqual({});
    expect(getAmount(three, DAY)).toBe(3);
    expect(getProgress(three, DAY)).toBe(3 / 8);
    expect(getDailyGoal(three, DAY)).toBe('3 / 8 bardak');
    expect(getStreak(three, DAY)).toBe(0);
    expect(getWeeklyStreak(three, DAY)).toBe(0);
    const stats = getHabitStats(three, '2026-12-01', '2026-12-31', DAY);
    expect(stats).toMatchObject({ count: 0, total: 3 });
    expect(getAmountSeries(three, DAY, DAY)).toEqual({ [DAY]: 3 });
  });

  test('hedefe ulaşınca ya da aşınca kendiliğinden yapıldı olur', () => {
    const full = add(three, 5);
    expect(full.done).toEqual({ [DAY]: 8 });
    expect(full.partial).toBeUndefined();
    expect(getProgress(full, DAY)).toBe(1);
    expect(add(three, 10).done).toEqual({ [DAY]: 13 });
  });

  test('günlük hedef yoksa ilk ekleme günü yapıldı sayar', () => {
    const added = add(makeHabit(), 1);
    expect(added.done).toEqual({ [DAY]: 1 });
    expect(getProgress(added, DAY)).toBeNull();
  });

  test('elle tiklemek miktarı hedefe tamamlar', () => {
    const complete = (item: Habit) => setRecord(item, DAY, completeDay(item, DAY));
    expect(complete(three).done).toEqual({ [DAY]: 8 });
    expect(complete(habit).done).toEqual({ [DAY]: 8 });
    expect(complete(makeHabit()).done).toEqual({ [DAY]: 0 });
    expect(complete(makeHabit({ skipAmount: true })).done).toEqual({ [DAY]: 1 });
    // Hareketlerin toplamı uydurulamaz; gün, girilen miktarla yapıldı sayılır.
    const gym = makeHabit({ template: 'strength', dailyTarget: 100, partial: { [DAY]: 40 } });
    expect(complete(gym).done).toEqual({ [DAY]: 40 });
  });

  test('tamamlarken diğer detaylar korunur', () => {
    const details = { [DAY]: { template: 'reading' as const, values: { pages: 5, book: 'Kitap' } } };
    const book = makeHabit({ template: 'reading', dailyTarget: 20, partial: { [DAY]: 5 }, details });
    const full = setRecord(book, DAY, completeDay(book, DAY));
    expect(full.details?.[DAY].values).toEqual({ pages: 20, book: 'Kitap' });
  });

  test('silinen kayıttan iz kalmaz', () => {
    const cleared = setRecord(three, DAY, null);
    expect(getAmount(cleared, DAY)).toBe(0);
    expect(cleared.partial).toBeUndefined();
    expect(setRecord(add(three, 5), DAY, null).done).toEqual({});
  });

  test('hedef değişince gün yeni hedefe göre değerlendirilir', () => {
    const change = (item: Habit, dailyTarget?: number) =>
      rejudgeDay(item, { ...item, dailyTarget }, DAY);
    const full = add(three, 5);
    expect(change(full, 10).partial).toEqual({ [DAY]: 8 });
    expect(change(three, 3).done).toEqual({ [DAY]: 3 });
    expect(change(three).done).toEqual({ [DAY]: 3 });
    // Hedef düşerken yapılmış gün yapılmış kalır; miktarsız işaret de bozulmaz.
    const old = makeHabit({ dailyTarget: 8, done: { [DAY]: 3, '2026-12-20': 3 } });
    expect(change(old, 5).done).toEqual(old.done);
    expect(change(old, 10).done).toEqual({ '2026-12-20': 3 });
    const bare = makeHabit({ done: { [DAY]: 0 } });
    expect(change(bare, 8).done).toEqual({ [DAY]: 0 });
  });

  test('eskiden hedefin altında yapıldı sayılan gün öyle kalır', () => {
    const old = makeHabit({ dailyTarget: 8, done: { [DAY]: 3 } });
    expect(getStreak(old, DAY)).toBe(1);
    expect(getProgress(old, DAY)).toBe(1);
  });

  test('hedef dolmadıkça hatırlatılır', () => {
    const now = new Date(2026, 11, 21, 12);
    const days = (item: Habit) =>
      planReminders([{ ...item, weeklyTarget: 7, reminder: '20:00' }], now, 1).map(({ day }) => day);
    expect(days(three)).toEqual([DAY]);
    expect(days(add(three, 5))).toEqual(['2026-12-22']);
  });
});

test('dolan kartın üstündeki yazılar bütün paletlerde okunur', () => {
  for (const palette of PALETTES) {
    for (const dark of [false, true]) {
      for (const { hex } of getHabitColors(palette)) {
        const { theme, fill } = getCardColors(hex, palette, getTheme(palette.id, dark));
        expect(contrast(fill, theme.text)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(fill, theme.muted)).toBeGreaterThanOrEqual(4.5);
        // Dolu kısım boş kısımdan ayırt edilmeli.
        expect(contrast(fill, theme.card)).toBeGreaterThanOrEqual(palette.habitColors ? 1.2 : 1.1);
      }
    }
  }
});

test('kalan miktar yalnızca yarım kalan günde yazılır', () => {
  const habit = makeHabit({ dailyTarget: 2.5, partial: { [DAY]: 0.7 } });
  expect(getRemaining(habit, DAY)).toBe('1,8 bardak kaldı');
  expect(getRemaining(habit, '2026-12-20')).toBeNull();
  expect(getRemaining(makeHabit({ dailyTarget: 8, done: { [DAY]: 8 } }), DAY)).toBeNull();
});

test('yürüyüşte karttan ekleme birimin alanını artırır, diğer detaylar kalır', () => {
  const details = { [DAY]: { template: 'walk' as const, values: { steps: 4000, distance: 3 } } };
  const walk = makeHabit({ template: 'walk', unit: 'step', dailyTarget: 10000, partial: { [DAY]: 4000 }, details });
  expect(addAmount(walk, DAY, 1000)).toEqual({
    amount: 5000,
    details: { template: 'walk', values: { steps: 5000, distance: 3 } },
  });
});

test('süresi saatlerden hesaplanan uyku karttan değiştirilmez, eliyle yazılan değiştirilir', () => {
  const values = { bed: '01:00', wake: '07:00', hours: 6 };
  const details = { [DAY]: { template: 'sleep' as const, values } };
  const sleep = makeHabit({ template: 'sleep', unit: 'hour', dailyTarget: 8, quickAdd: 1, partial: { [DAY]: 6 }, details });
  expect(getQuickStep(sleep, DAY)).toBeNull();
  expect(completeDay(sleep, DAY)).toEqual({ amount: 6, details: details[DAY], complete: true });
  const manual = { ...sleep, details: { [DAY]: { template: 'sleep' as const, values: { hours: 6 } } } };
  expect(getQuickStep(manual, DAY)).toBe(1);
  expect(completeDay(manual, DAY)).toMatchObject({ amount: 8, details: { values: { hours: 8 } } });
});

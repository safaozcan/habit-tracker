import { getBuckets, getDailyTargets, getWeeks, getWeekTargets } from '../charts';
import { changeDailyTarget, changeGoal, dailyTargetOn, getWeekTarget, goalOn } from '../goals';
import { getDailyGoal, setRecord } from '../records';
import { getHabitStats, getWeeklyStreak } from '../stats';
import { doneOn, makeHabit } from '../testHabit';

// 21 Aralık 2026 Pazartesi'dir.
const TODAY = '2026-12-21';

describe('hedef değişikliği', () => {
  const habit = makeHabit({ weeklyTarget: 3 });

  test('yalnızca değiştiği günden sonrasını etkiler', () => {
    const changed = changeGoal(habit, { weeklyTarget: 5 }, TODAY);
    expect(changed.weeklyTarget).toBe(5);
    expect(goalOn(changed, '2026-12-20').weeklyTarget).toBe(3);
    expect(goalOn(changed, TODAY).weeklyTarget).toBe(5);
  });

  test('eski ayın hedefi aynı kalır, içinde bulunulan ay ikisinin toplamıdır', () => {
    const changed = changeGoal(habit, { weeklyTarget: 7 }, '2026-12-15');
    const november = ['2026-11-01', '2026-11-30'] as const;
    expect(getHabitStats(changed, ...november, TODAY)).toEqual(
      getHabitStats(habit, ...november, TODAY),
    );
    // 14 gün haftada 3 (6) + 7 gün her gün (7)
    expect(getHabitStats(changed, '2026-12-01', '2026-12-31', TODAY)?.planned).toBe(13);
  });

  test('aynı gün içindeki denemeler geçmişte iz bırakmaz', () => {
    const tried = changeGoal(habit, { weeklyTarget: 5 }, TODAY);
    const again = changeGoal(tried, { weeklyTarget: 6 }, TODAY);
    expect(again.goalHistory).toHaveLength(1);
    expect(goalOn(again, '2026-12-20').weeklyTarget).toBe(3);
    expect(changeGoal(again, { weeklyTarget: 3 }, TODAY).goalHistory).toBeUndefined();
  });

  test('birden çok değişiklik sırayla saklanır', () => {
    const second = changeGoal(habit, { weeklyTarget: 5 }, '2026-11-01');
    const third = changeGoal(second, { weeklyTarget: 2 }, '2026-12-01');
    const targets = ['2026-10-31', '2026-11-01', '2026-11-30', '2026-12-01'];
    expect(targets.map((day) => goalOn(third, day).weeklyTarget)).toEqual([3, 5, 5, 2]);
  });

  test('bugün eklenen alışkanlıkta geçmiş oluşmaz', () => {
    const added = makeHabit({ createdOn: TODAY, weeklyTarget: 3 });
    expect(changeGoal(added, { weeklyTarget: 5 }, TODAY).goalHistory).toBeUndefined();
  });

  test('hedef aynıysa bir şey değişmez', () => {
    expect(changeGoal(habit, { weeklyTarget: 3 }, TODAY)).toEqual(habit);
  });
});

test('haftalık seri, her haftayı kendi hedefiyle değerlendirir', () => {
  const done = doneOn('2026-12-07', '2026-12-09', '2026-12-14', '2026-12-16');
  const habit = makeHabit({ weeklyTarget: 2, done });
  expect(getWeeklyStreak(changeGoal(habit, { weeklyTarget: 5 }, TODAY), TODAY)).toBe(2);
});

describe('hafta ortasında değişen hedef', () => {
  // 14 Aralık 2026 Pazartesi, 17 Aralık Perşembe'dir.
  test('haftanın her günü kendi hedefiyle sayılır', () => {
    const changed = changeGoal(makeHabit({ weeklyTarget: 3 }), { weeklyTarget: 5 }, '2026-12-17');
    expect(getWeekTarget(changed, '2026-12-07')).toBe(3);
    // 3 gün haftada 3 + 4 gün haftada 5 = 29/7
    expect(getWeekTarget(changed, '2026-12-14')).toBe(4);
    expect(getWeekTarget(changed, '2026-12-21')).toBe(5);
  });

  test('belirli günlerde önceki günlerin planı aynı kalır', () => {
    const habit = makeHabit({ weeklyTarget: 3, weekdays: [0, 2, 4] });
    const changed = changeGoal(habit, { weeklyTarget: 2, weekdays: [1, 3] }, '2026-12-17');
    // Pazartesi ve Çarşamba eski plandan, Perşembe yenisinden
    expect(getWeekTarget(changed, '2026-12-14')).toBe(3);
  });
});

describe('günlük miktar hedefi', () => {
  const habit = makeHabit({ dailyTarget: 8, done: { '2026-12-20': 8, [TODAY]: 8 } });

  test('değişince önceki günler eski hedefiyle kalır', () => {
    const changed = changeDailyTarget(habit, 10, TODAY);
    expect(getDailyGoal(changed, '2026-12-20')).toBe('8 / 8 bardak ✓');
    expect(getDailyGoal(changed, TODAY)).toBe('8 / 10 bardak');
  });

  test('önceki güne kayıt, o günün hedefine göre değerlendirilir', () => {
    const changed = changeDailyTarget(makeHabit({ dailyTarget: 8 }), 10, TODAY);
    const yesterday = setRecord(changed, '2026-12-20', { amount: 8 });
    const both = setRecord(yesterday, TODAY, { amount: 8 });
    expect(both.done).toEqual({ '2026-12-20': 8 });
    expect(both.partial).toEqual({ [TODAY]: 8 });
  });

  test('sonradan eklenen hedef önceki günlere yazılmaz, kaldırılan hedef onlarda kalır', () => {
    const added = changeDailyTarget(makeHabit(), 8, TODAY);
    expect(dailyTargetOn(added, '2026-12-20')).toBeUndefined();
    expect(dailyTargetOn(added, TODAY)).toBe(8);
    const removed = changeDailyTarget(habit, undefined, TODAY);
    expect(dailyTargetOn(removed, '2026-12-20')).toBe(8);
    expect(dailyTargetOn(removed, TODAY)).toBeUndefined();
  });

  test('aynı gün geri alınan değişiklik iz bırakmaz', () => {
    const again = changeDailyTarget(changeDailyTarget(habit, 10, TODAY), 12, TODAY);
    expect(again.dailyTargetHistory).toEqual([{ dailyTarget: 8, until: '2026-12-20' }]);
    expect(changeDailyTarget(again, 8, TODAY).dailyTargetHistory).toBeUndefined();
  });

  test('bugün eklenen alışkanlıkta ve aynı hedefte geçmiş oluşmaz', () => {
    const added = makeHabit({ createdOn: TODAY, dailyTarget: 8 });
    expect(changeDailyTarget(added, 10, TODAY).dailyTargetHistory).toBeUndefined();
    expect(changeDailyTarget(habit, 8, TODAY)).toBe(habit);
  });
});

test('grafikteki hedef çizgisi değiştiği yerde değişir', () => {
  const weekly = changeGoal(makeHabit({ weeklyTarget: 3 }), { weeklyTarget: 5 }, '2026-12-17');
  const weeks = getWeeks('2026-12-01', '2026-12-31');
  expect(getWeekTargets(weekly, weeks, '2026-12-01', TODAY)).toEqual({
    values: [3, 3, 4, 5, 5],
    label: 'Haftalık hedef: 3 → 5 gün',
  });
  const daily = changeDailyTarget(makeHabit({ dailyTarget: 8 }), 10, TODAY);
  const targets = getDailyTargets(daily, getBuckets(2026, 11));
  expect(targets?.values.slice(18, 22)).toEqual([8, 8, 10, 10]);
  expect(targets?.label).toBe('Günlük hedef: 8 → 10 bardak');
  expect(getDailyTargets(makeHabit(), getBuckets(2026, 11))).toBeUndefined();
});

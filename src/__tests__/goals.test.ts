import { changeGoal, goalOn } from '../goals';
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

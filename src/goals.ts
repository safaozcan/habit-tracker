import { addDays, DAYS_FROM_MONDAY, weekdayIndex } from './dates';
import type { Goal, Habit } from './storage';

/** Hedef eksikse null. weekdays: belirli günler seçiliyorsa o günler; hepsi seçiliyse her gündür. */
export function toGoal(weekdays: number[] | null, weeklyTarget: number | null): Goal | null {
  if (weekdays) {
    if (weekdays.length === 0) return null;
    return weekdays.length === 7 ? { weeklyTarget: 7 } : { weeklyTarget: weekdays.length, weekdays };
  }
  return weeklyTarget === null ? null : { weeklyTarget };
}

export const isSameGoal = (a: Goal, b: Goal) =>
  a.weeklyTarget === b.weeklyTarget && a.weekdays?.join() === b.weekdays?.join();

/** O gün geçerli olan hedef */
export function goalOn(habit: Habit, day: string): Goal {
  return habit.goalHistory?.find(({ until }) => day <= until) ?? habit;
}

/** O gün yapılması bekleniyor mu? Belirli günler seçilmediyse her gün beklenir. */
export function isExpected(habit: Habit, day: string): boolean {
  const { weekdays } = goalOn(habit, day);
  return !weekdays || weekdays.includes(weekdayIndex(day));
}

/** "Pzt, Çar, Cum" */
export function formatWeekdays(weekdays: number[]): string {
  const key = weekdays.join('');
  if (key === '01234') return 'Hafta içi';
  if (key === '56') return 'Hafta sonu';
  return weekdays.map((index) => DAYS_FROM_MONDAY[index]).join(', ');
}

/** Hedefi bugünden itibaren değiştirir; önceki günler eski hedefiyle hesaplanmaya devam eder. */
export function changeGoal(habit: Habit, goal: Goal, today: string): Habit {
  if (isSameGoal(habit, goal)) return habit;
  const yesterday = addDays(today, -1);
  const { goalHistory = [], ...rest } = habit;
  const last = goalHistory[goalHistory.length - 1];
  const isNew = habit.createdOn >= today && Object.keys(habit.done).every((day) => day >= today);

  let history = goalHistory;
  if (last?.until === yesterday) {
    // Bugün ikinci kez değişiyor: aradaki hedef hiç geçerli olmadı.
    if (isSameGoal(last, goal)) history = goalHistory.slice(0, -1);
  } else if (!isNew) {
    const { weeklyTarget, weekdays } = habit;
    history = [...goalHistory, { weeklyTarget, weekdays, until: yesterday }];
  }
  const changed: Habit = {
    ...rest,
    weeklyTarget: goal.weeklyTarget,
    weekdays: goal.weekdays,
  };
  return history.length > 0 ? { ...changed, goalHistory: history } : changed;
}

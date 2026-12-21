import { addDays } from './dates';
import type { Goal, Habit } from './storage';

const isSameGoal = (a: Goal, b: Goal) => a.weeklyTarget === b.weeklyTarget;

/** O gün geçerli olan hedef */
export function goalOn(habit: Habit, day: string): Goal {
  return habit.goalHistory?.find(({ until }) => day <= until) ?? habit;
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
    history = [...goalHistory, { weeklyTarget: habit.weeklyTarget, until: yesterday }];
  }
  const changed: Habit = { ...rest, weeklyTarget: goal.weeklyTarget };
  return history.length > 0 ? { ...changed, goalHistory: history } : changed;
}

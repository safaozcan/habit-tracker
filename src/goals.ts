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

type Pause = { from: string; to?: string };

const includesDay = ({ from, to }: Pause, day: string) => from <= day && (!to || day <= to);

export function isPaused(habit: Habit, day: string): boolean {
  return habit.pauses?.some((pause) => includesDay(pause, day)) ?? false;
}

/** Verilen günden itibaren ara verir; daha sonraki bir araya kadar ya da devam edilene kadar sürer. */
export function pauseFrom(habit: Habit, day: string): Habit {
  if (isPaused(habit, day)) return habit;
  const pauses = habit.pauses ?? [];
  const next = pauses.find(({ from }) => from > day);
  const pause: Pause = next ? { from: day, to: addDays(next.from, -1) } : { from: day };
  return {
    ...habit,
    pauses: [...pauses, pause].sort((a, b) => (a.from < b.from ? -1 : 1)),
  };
}

/** O günü kapsayan arayı bir önceki günde bitirir. */
export function resumeFrom(habit: Habit, day: string): Habit {
  if (!isPaused(habit, day)) return habit;
  const pauses = habit.pauses?.flatMap((pause): Pause[] => {
    if (!includesDay(pause, day)) return [pause];
    return pause.from === day ? [] : [{ from: pause.from, to: addDays(day, -1) }];
  });
  return { ...habit, pauses: pauses?.length ? pauses : undefined };
}

/**
 * Pazartesiyle başlayan haftada yapılması gereken gün sayısı. Ara verilen günlerin payı düşer;
 * haftanın tamamında ara verildiyse 0'dır. Hafta içinde değişen hedefte sonuncusu geçerlidir.
 */
export function getWeekTarget(habit: Habit, monday: string): number {
  const { weeklyTarget, weekdays } = goalOn(habit, addDays(monday, 6));
  const active = [0, 1, 2, 3, 4, 5, 6].filter((index) => !isPaused(habit, addDays(monday, index)));
  if (weekdays) return weekdays.filter((index) => active.includes(index)).length;
  return Math.round((weeklyTarget * active.length) / 7);
}

/** O gün yapılması bekleniyor mu? Ara verilen ve planda olmayan günlerde beklenmez. */
export function isExpected(habit: Habit, day: string): boolean {
  if (isPaused(habit, day)) return false;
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
  const isNew = habit.createdOn >= today && Object.keys({ ...habit.done, ...habit.partial }).every((day) => day >= today);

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

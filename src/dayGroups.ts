import { isDone } from './dates';
import { isExpected, isScheduled } from './goals';
import { firstDay } from './stats';
import type { Habit } from './storage';

type DayGroups = {
  /** O gün yapılacaklar ve planda olmasa da kaydı olanlar */
  planned: Habit[];
  /** O gün planda olan ama ara verilenler */
  paused: Habit[];
  /** Haftanın başka günlerine kurulanlar; kart olarak gösterilmez. */
  otherDays: Habit[];
};

/** Ana ekranda seçili güne göre alışkanlıkları ayırır; o gün henüz başlamamış olanlar girmez. */
export function groupByDay(habits: Habit[], day: string): DayGroups {
  const groups: DayGroups = { planned: [], paused: [], otherDays: [] };
  for (const habit of habits) {
    if (firstDay(habit) > day) continue;
    const hasRecord = day in habit.done || day in (habit.partial ?? {});
    if (hasRecord || isExpected(habit, day)) groups.planned.push(habit);
    else if (isScheduled(habit, day)) groups.paused.push(habit);
    else groups.otherDays.push(habit);
  }
  return groups;
}

/** O günün kartlarından kaçı yapıldı? */
export function getDayStatus(habits: Habit[], day: string): { done: number; total: number } {
  const { planned } = groupByDay(habits, day);
  return { done: planned.filter((habit) => isDone(habit.done, day)).length, total: planned.length };
}

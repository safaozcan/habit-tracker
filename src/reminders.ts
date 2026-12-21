import { addDays, countWeek, isDone, toKey, weekStart } from './dates';
import { getWeekTarget, isExpected } from './goals';
import type { Habit } from './storage';

export type Reminder = {
  /** Gün, saat ve yazıyı içerir; biri değişince bildirim yeniden kurulur. */
  id: string;
  habitId: string;
  day: string;
  date: Date;
  title: string;
};

const MAX_DAYS = 60;

/**
 * Kurulacak bildirimler, en yakından başlayarak en çok `limit` tane. Tekrarlayan bildirim
 * kullanılmaz: işaretlenen günün bildirimi tek başına iptal edilemezdi.
 */
export function planReminders(habits: Habit[], now: Date, limit: number): Reminder[] {
  const today = toKey(now);
  const thisWeek = weekStart(today);
  const reminders: Reminder[] = [];

  for (const habit of habits) {
    if (!habit.reminder || habit.deletedOn) continue;
    const [hour, minute] = habit.reminder.split(':').map(Number);
    // Haftalık sayı hedefinde, hedef tuttuysa haftanın kalan günleri serbesttir.
    const weekTarget = getWeekTarget(habit, thisWeek);
    const isWeekMet =
      !habit.weekdays && habit.weeklyTarget < 7 && countWeek(habit.done, thisWeek) >= weekTarget;
    const title = `${habit.emoji} ${habit.name}`;

    for (let i = 0; i < MAX_DAYS; i += 1) {
      const day = addDays(today, i);
      if (isDone(habit.done, day) || !isExpected(habit, day)) continue;
      if (isWeekMet && weekStart(day) === thisWeek) continue;
      const [year, month, date] = day.split('-').map(Number);
      const at = new Date(year, month - 1, date, hour, minute);
      if (at <= now) continue;
      const id = `reminder|${habit.id}|${day}|${habit.reminder}|${title}`;
      reminders.push({ id, habitId: habit.id, day, date: at, title });
    }
  }
  return reminders.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, limit);
}

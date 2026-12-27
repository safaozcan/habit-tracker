import { addDays, countWeek, isDone, toKey, weekdayIndex, weekStart } from './dates';
import { getWeekTarget, isExpected, isPaused } from './goals';
import type { Habit } from './storage';
import { habitName } from './habitName';
import { tl } from './i18n';

export type Reminder = {
  /** Gün, saat ve yazıları içerir; biri (dil dahil) değişince bildirim yeniden kurulur. */
  id: string;
  habitId: string;
  day: string;
  date: Date;
  title: string;
  body: string;
};

const MAX_DAYS = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

/** O günün cümlesi; cümleler gün gün sırayla döner. UTC ile sayılır, saat dilimi sırayı bozmaz. */
export function reminderBody(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  const bodies = tl('reminder.bodies');
  return bodies[(Date.UTC(year, month - 1, date) / DAY_MS) % bodies.length];
}

/** O günün hatırlatma saati; o gün hatırlatılmayacaksa null */
export function getReminderTime(habit: Habit, day: string): string | null {
  const { reminder } = habit;
  if (!reminder) return null;
  if (typeof reminder === 'string') return isExpected(habit, day) ? reminder : null;
  // Elle seçilen gün, hedefte olmasa da hatırlatılır.
  return isPaused(habit, day) ? null : (reminder[weekdayIndex(day)] ?? null);
}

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
    // Haftalık sayı hedefinde, hedef tuttuysa haftanın kalan günleri serbesttir.
    const weekTarget = getWeekTarget(habit, thisWeek);
    const isWeekMet =
      !habit.weekdays && habit.weeklyTarget < 7 && countWeek(habit.done, thisWeek) >= weekTarget;
    const title = `${habit.emoji} ${habitName(habit)}`;

    for (let i = 0; i < MAX_DAYS; i += 1) {
      const day = addDays(today, i);
      const time = getReminderTime(habit, day);
      if (!time || isDone(habit.done, day)) continue;
      if (isWeekMet && weekStart(day) === thisWeek) continue;
      const [year, month, date] = day.split('-').map(Number);
      const [hour, minute] = time.split(':').map(Number);
      const at = new Date(year, month - 1, date, hour, minute);
      if (at <= now) continue;
      const body = reminderBody(day);
      const id = `reminder|${habit.id}|${day}|${time}|${title}|${body}`;
      reminders.push({ id, habitId: habit.id, day, date: at, title, body });
    }
  }
  return reminders.sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, limit);
}

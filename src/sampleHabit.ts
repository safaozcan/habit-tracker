import { addDays, weekdayIndex, weekStart } from './dates';
import { HABIT_PRESETS } from './presets';
import type { Habit } from './storage';

const STREAK = 4;
/** Örnek günlerin miktarı, sayfa */
const PAGES = 20;

/** İlk kurulumdaki örnek kart; haftanın hangi günü olursa olsun 4 günlük ve 2 haftalık seri gösterir. */
export function getSampleHabit(today: string): Habit {
  const book = HABIT_PRESETS.find(({ id }) => id === 'read-book')!;
  const gap = addDays(today, -STREAK);
  const lastDays = Array.from({ length: STREAK }, (_, index) => addDays(today, -index));
  // Bu haftanın hedefi dolduysa geçen hafta, dolmadıysa ondan önceki hafta da tamamlanır.
  const weeks = weekdayIndex(today) >= STREAK - 1 ? 1 : 2;
  const earlier = Array.from({ length: weeks }, (_, week) => {
    const monday = addDays(weekStart(today), -7 * (week + 1));
    return Array.from({ length: STREAK }, (_, index) => addDays(monday, index));
  }).flat();
  const days = [...lastDays, ...earlier].filter((day) => day !== gap);
  return {
    id: 'sample',
    presetId: book.id,
    name: '',
    emoji: book.emoji,
    color: book.color,
    unit: book.unit,
    skipAmount: false,
    template: book.template,
    weeklyTarget: STREAK,
    createdOn: addDays(weekStart(today), -7 * weeks),
    done: Object.fromEntries(days.map((day) => [day, PAGES])),
  };
}

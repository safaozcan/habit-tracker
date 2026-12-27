import { addDays, weekdayLabels, weekdayIndex, weekStart } from './dates';
import { t } from './i18n';
import type { DailyTarget, Goal, Habit } from './storage';

/** Hiç gün seçilmediyse null. weekdays: belirli günler seçiliyorsa o günler; hepsi seçiliyse her gündür. */
export function toGoal(weekdays: number[] | null, weeklyTarget: number): Goal | null {
  if (weekdays) {
    if (weekdays.length === 0) return null;
    return weekdays.length === 7 ? { weeklyTarget: 7 } : { weeklyTarget: weekdays.length, weekdays };
  }
  return { weeklyTarget };
}

export const isSameGoal = (a: Goal, b: Goal) =>
  a.weeklyTarget === b.weeklyTarget && a.weekdays?.join() === b.weekdays?.join();

/**
 * Günün haftasında geçerli olan hedef. Haftanın tamamı, pazar günü geçerli olan hedefle sayılır;
 * hafta içindeki değişiklik o haftanın önceki günlerini de kapsar.
 */
export function goalOn(habit: Habit, day: string): Goal {
  // Yıllık grafikler her gün için sorar; hedefi hiç değişmeyende hafta hesaplanmaz.
  if (!habit.goalHistory) return habit;
  const sunday = addDays(weekStart(day), 6);
  return habit.goalHistory.find(({ until }) => sunday <= until) ?? habit;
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
 * haftanın tamamında ara verildiyse 0'dır. Hedef hafta içinde değiştiyse haftanın tamamı yeni
 * hedefle sayılır.
 */
export function getWeekTarget(habit: Habit, monday: string): number {
  // Yuvarlama hatası birikmesin diye günlerin payı yedide bir cinsinden toplanır.
  let sevenths = 0;
  for (let index = 0; index < 7; index += 1) {
    sevenths += getDayShare(habit, addDays(monday, index));
  }
  return Math.round(sevenths / 7);
}

/** Günün hedefe katkısı, yedide bir gün cinsinden: haftada 3 gün hedefinde her gün 3'tür. */
export function getDayShare(habit: Habit, day: string): number {
  if (isPaused(habit, day)) return 0;
  const { weeklyTarget, weekdays } = goalOn(habit, day);
  if (!weekdays) return weeklyTarget;
  return weekdays.includes(weekdayIndex(day)) ? 7 : 0;
}

/** O gün yapılması bekleniyor mu? Ara verilen ve planda olmayan günlerde beklenmez. */
export function isExpected(habit: Habit, day: string): boolean {
  return !isPaused(habit, day) && isScheduled(habit, day);
}

/**
 * Hedef o günü kapsıyor mu? Ara verilmiş olmasına bakmaz. `goalOn`'dan farklı olarak o günkü plana
 * bakar: hafta ortasında değişen plan, geçmiş boş günleri kaçırılmış saydırıp seriyi bozmaz.
 */
export function isScheduled(habit: Habit, day: string): boolean {
  const { weekdays } = habit.goalHistory?.find(({ until }) => day <= until) ?? habit;
  return !weekdays || weekdays.includes(weekdayIndex(day));
}

/** "Pzt, Çar, Cum" */
export function formatWeekdays(weekdays: number[]): string {
  const key = weekdays.join('');
  if (key === '01234') return t('goal.weekdays');
  if (key === '56') return t('goal.weekend');
  const labels = weekdayLabels('short');
  return weekdays.map((index) => labels[index]).join(', ');
}

/** Değişen hedefin geçmişi: eskisi düne kadar geçerli sayılır. */
function extendHistory<T extends object>(
  habit: Habit,
  history: (T & { until: string })[],
  old: T,
  isRestored: (last: T) => boolean,
  today: string,
): (T & { until: string })[] | undefined {
  const yesterday = addDays(today, -1);
  const last = history[history.length - 1];
  const days = Object.keys({ ...habit.done, ...habit.partial });
  const isNew = habit.createdOn >= today && days.every((day) => day >= today);

  let next = history;
  if (last?.until === yesterday) {
    // Bugün ikinci kez değişiyor: aradaki hedef hiç geçerli olmadı.
    if (isRestored(last)) next = history.slice(0, -1);
  } else if (!isNew) {
    next = [...history, { ...old, until: yesterday }];
  }
  return next.length > 0 ? next : undefined;
}

/**
 * Hedefi değiştirir. Eskisi düne kadar geçerli diye saklanır ama `goalOn` haftaya göre okur:
 * bu haftanın tamamı yeni hedefle, önceki haftalar eski hedefleriyle hesaplanır.
 */
export function changeGoal(habit: Habit, goal: Goal, today: string): Habit {
  if (isSameGoal(habit, goal)) return habit;
  const { weeklyTarget, weekdays, goalHistory = [] } = habit;
  const isRestored = (last: Goal) => isSameGoal(last, goal);
  return {
    ...habit,
    weeklyTarget: goal.weeklyTarget,
    weekdays: goal.weekdays,
    goalHistory: extendHistory(habit, goalHistory, { weeklyTarget, weekdays }, isRestored, today),
  };
}

/** O gün geçerli olan günlük miktar hedefi */
export function dailyTargetOn(habit: Habit, day: string): number | undefined {
  const past = habit.dailyTargetHistory?.find(({ until }) => day <= until);
  return past ? past.dailyTarget : habit.dailyTarget;
}

/** Günlük miktar hedefini bugünden itibaren değiştirir ya da kaldırır; önceki günler etkilenmez. */
export function changeDailyTarget(
  habit: Habit,
  dailyTarget: number | undefined,
  today: string,
): Habit {
  if (habit.dailyTarget === dailyTarget) return habit;
  const history = habit.dailyTargetHistory ?? [];
  const old: DailyTarget = { dailyTarget: habit.dailyTarget };
  const isRestored = (last: DailyTarget) => last.dailyTarget === dailyTarget;
  return {
    ...habit,
    dailyTarget,
    dailyTargetHistory: extendHistory(habit, history, old, isRestored, today),
  };
}

import type { Habit } from './storage';

/** Testler için alışkanlık; yalnızca denenen alanlar verilir. */
export function makeHabit(fields: Partial<Habit> = {}): Habit {
  return {
    id: '1-test',
    name: 'Su iç',
    emoji: '💧',
    color: '#4A90D9',
    unit: 'bardak',
    skipAmount: false,
    template: 'amount',
    weeklyTarget: 7,
    createdOn: '2026-01-01',
    done: {},
    ...fields,
  };
}

/** Verilen günleri miktarsız yapılmış sayar. */
export function doneOn(...days: string[]): Record<string, number> {
  return Object.fromEntries(days.map((day) => [day, 0]));
}

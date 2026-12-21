import { addDays, getWeekCount, weekStart } from '../dates';
import { getStreak, getWeeklyStreak } from '../stats';
import { doneOn, makeHabit } from '../testHabit';

// 21 Aralık 2026 Pazartesi'dir.
const TODAY = '2026-12-21';

describe('addDays', () => {
  test('ay, yıl ve artık yıl geçişleri', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
});

test('hafta Pazartesi başlar', () => {
  expect(weekStart('2026-12-20')).toBe('2026-12-14');
  expect(weekStart(TODAY)).toBe(TODAY);
});

describe('günlük seri', () => {
  const streak = (done: Record<string, number>, today: string) =>
    getStreak(makeHabit({ done }), today);

  test('bugün işaretlenmediyse dünden sayılır', () => {
    expect(streak(doneOn('2026-12-19', '2026-12-20'), TODAY)).toBe(2);
    expect(streak(doneOn('2026-12-19', '2026-12-20', TODAY), TODAY)).toBe(3);
  });

  test('dün yapılmadıysa seri biter', () => {
    expect(streak(doneOn('2026-12-18', '2026-12-19'), TODAY)).toBe(0);
  });

  test('yıl geçişinde sürer', () => {
    expect(streak(doneOn('2026-12-30', '2026-12-31', '2027-01-01'), '2027-01-01')).toBe(3);
  });

  test('miktarı 0 olan gün yapılmış sayılır', () => {
    expect(streak({ [TODAY]: 0 }, TODAY)).toBe(1);
  });
});

describe('haftalık seri', () => {
  const twoWeeks = doneOn('2026-12-07', '2026-12-09', '2026-12-14', '2026-12-20');
  const weekly = (done: Record<string, number>, weeklyTarget: number) =>
    getWeeklyStreak(makeHabit({ done, weeklyTarget }), TODAY);

  test('bu haftanın hedefi tutmadıysa geçen haftadan sayılır', () => {
    expect(weekly(twoWeeks, 2)).toBe(2);
    expect(weekly(twoWeeks, 3)).toBe(0);
  });

  test('bu hafta tutarsa o da sayılır', () => {
    expect(weekly({ ...twoWeeks, [TODAY]: 0 }, 1)).toBe(3);
  });

  test('hafta sayısı yalnızca Pazartesi-Pazar arasıdır', () => {
    expect(getWeekCount(twoWeeks, '2026-12-20')).toBe(2);
    expect(getWeekCount(twoWeeks, TODAY)).toBe(0);
  });
});

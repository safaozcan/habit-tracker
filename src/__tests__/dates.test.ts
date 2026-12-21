import { addDays, getStreak, getWeekCount, getWeeklyStreak, weekStart } from '../dates';
import { doneOn } from '../testHabit';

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
  test('bugün işaretlenmediyse dünden sayılır', () => {
    expect(getStreak(doneOn('2026-12-19', '2026-12-20'), TODAY)).toBe(2);
    expect(getStreak(doneOn('2026-12-19', '2026-12-20', TODAY), TODAY)).toBe(3);
  });

  test('dün yapılmadıysa seri biter', () => {
    expect(getStreak(doneOn('2026-12-18', '2026-12-19'), TODAY)).toBe(0);
  });

  test('yıl geçişinde sürer', () => {
    expect(getStreak(doneOn('2026-12-30', '2026-12-31', '2027-01-01'), '2027-01-01')).toBe(3);
  });

  test('miktarı 0 olan gün yapılmış sayılır', () => {
    expect(getStreak({ [TODAY]: 0 }, TODAY)).toBe(1);
  });
});

describe('haftalık seri', () => {
  const twoWeeks = doneOn('2026-12-07', '2026-12-09', '2026-12-14', '2026-12-20');

  test('bu haftanın hedefi tutmadıysa geçen haftadan sayılır', () => {
    expect(getWeeklyStreak(twoWeeks, TODAY, 2)).toBe(2);
    expect(getWeeklyStreak(twoWeeks, TODAY, 3)).toBe(0);
  });

  test('bu hafta tutarsa o da sayılır', () => {
    expect(getWeeklyStreak({ ...twoWeeks, [TODAY]: 0 }, TODAY, 1)).toBe(3);
  });

  test('hafta sayısı yalnızca Pazartesi-Pazar arasıdır', () => {
    expect(getWeekCount(twoWeeks, '2026-12-20')).toBe(2);
    expect(getWeekCount(twoWeeks, TODAY)).toBe(0);
  });
});

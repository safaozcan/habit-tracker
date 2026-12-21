import { isExpected, isPaused, pauseFrom, resumeFrom } from '../goals';
import { getDayRates } from '../periodSummary';
import { getHabitStats, getStreak, getWeeklyStreak } from '../stats';
import { doneOn, makeHabit } from '../testHabit';

// 21 Aralık 2026 Pazartesi'dir.
const TODAY = '2026-12-21';

describe('ara verme ve devam etme', () => {
  const habit = makeHabit();

  test('devam edilene kadar açık kalır', () => {
    const paused = pauseFrom(habit, '2026-12-10');
    expect(isPaused(paused, '2026-12-09')).toBe(false);
    expect(isPaused(paused, TODAY)).toBe(true);
    expect(isExpected(paused, '2027-02-01')).toBe(false);
    const resumed = resumeFrom(paused, '2026-12-15');
    expect(isPaused(resumed, '2026-12-14')).toBe(true);
    expect(isPaused(resumed, '2026-12-15')).toBe(false);
  });

  test('başladığı gün devam edilirse ara hiç verilmemiş olur', () => {
    expect(resumeFrom(pauseFrom(habit, TODAY), TODAY).pauses).toBeUndefined();
  });

  test('sonraki araları bozmaz', () => {
    const later = resumeFrom(pauseFrom(habit, '2026-12-10'), '2026-12-15');
    expect(pauseFrom(later, '2026-12-01').pauses).toEqual([
      { from: '2026-12-01', to: '2026-12-09' },
      { from: '2026-12-10', to: '2026-12-14' },
    ]);
  });

  test('zaten ara verilen günde bir şey değişmez', () => {
    const paused = pauseFrom(habit, '2026-12-10');
    expect(pauseFrom(paused, '2026-12-12')).toBe(paused);
    expect(resumeFrom(habit, TODAY)).toBe(habit);
  });
});

test('ara verilen günler hedefe eklenmez', () => {
  const habit = resumeFrom(pauseFrom(makeHabit(), '2026-12-08'), '2026-12-15');
  expect(getHabitStats(habit, '2026-12-01', '2026-12-31', TODAY)?.planned).toBe(14);
  expect(getHabitStats(habit, '2026-12-08', '2026-12-14', TODAY)).toBeNull();
  const rates = getDayRates([habit], '2026-12-07', '2026-12-08', TODAY);
  expect(rates.map(({ tracked }) => tracked)).toEqual([1, 0]);
});

test('günlük seri aranın öncesinden sürer', () => {
  const done = doneOn('2026-12-12', '2026-12-13', '2026-12-20');
  const habit = resumeFrom(pauseFrom(makeHabit({ done }), '2026-12-14'), '2026-12-20');
  expect(getStreak(habit, TODAY)).toBe(3);
});

describe('haftalık seri', () => {
  test('tamamı ara verilen hafta ne sayılır ne bozar', () => {
    const done = doneOn('2026-12-02', '2026-12-03', '2026-12-15', '2026-12-16');
    const habit = makeHabit({ weeklyTarget: 2, done });
    const paused = resumeFrom(pauseFrom(habit, '2026-12-07'), '2026-12-14');
    expect(getWeeklyStreak(paused, TODAY)).toBe(2);
    expect(getWeeklyStreak(habit, TODAY)).toBe(1);
  });

  test('kısmen ara verilen haftanın hedefi kalan günlere göre azalır', () => {
    // 14-20 Aralık'ta 3 gün etkin: 7 yerine 3 gün yeter.
    const habit = makeHabit({ done: doneOn('2026-12-14', '2026-12-15', '2026-12-16') });
    expect(getWeeklyStreak(resumeFrom(pauseFrom(habit, '2026-12-17'), TODAY), TODAY)).toBe(1);
    expect(getWeeklyStreak(habit, TODAY)).toBe(0);
  });
});

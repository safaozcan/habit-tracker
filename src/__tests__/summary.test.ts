import { formatAmount, parseAmount } from '../amount';
import { getDoneSeries, getLongestStreak } from '../charts';
import { getDayRates, getMonthComparison, getYearComparison, withAccusative } from '../periodSummary';
import { doneOn, makeHabit } from '../testHabit';

const TODAY = '2026-12-21';

describe('miktar yazımı', () => {
  test.each([
    ['2,5', 2.5],
    ['2.5', 2.5],
    ['8.000', 8000],
    ['1.250,5', 1250.5],
    [' 3 ', 3],
  ])('%s okunur', (text, value) => expect(parseAmount(text)).toBe(value));

  test.each(['', '0', '-1', '1,234', 'üç', '1.2.3'])('"%s" geçersizdir', (text) =>
    expect(parseAmount(text)).toBeNull(),
  );

  test('Türkçe yazılır', () => {
    expect(formatAmount(8000)).toBe('8.000');
    expect(formatAmount(1250.5)).toBe('1.250,5');
  });
});

test('en uzun seri dönemin içinde aranır', () => {
  const habit = makeHabit({
    done: doneOn('2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-05'),
  });
  expect(getLongestStreak(getDoneSeries(habit, '2026-12-01', '2026-12-31'))).toBe(2);
});

test('gün oranları gelecek ve takip öncesi günleri saymaz', () => {
  const habit = makeHabit({ createdOn: '2026-12-20', done: doneOn('2026-12-20') });
  expect(getDayRates([habit], '2026-12-19', '2026-12-22', TODAY)).toEqual([
    { day: '2026-12-19', done: 0, tracked: 0 },
    { day: '2026-12-20', done: 1, tracked: 1 },
    { day: '2026-12-21', done: 0, tracked: 1 },
    { day: '2026-12-22', done: 0, tracked: 0 },
  ]);
});

describe('önceki dönemle karşılaştırma', () => {
  test('süren ay, önceki ayın aynı gününe kadarki kısmıyla kıyaslanır', () => {
    // Kasım'ın ilk 21 gününde %0; sonraki günlerdeki kayıt sayılmaz.
    const habit = makeHabit({ createdOn: '2026-11-01', done: doneOn('2026-11-25') });
    expect(getMonthComparison([habit], 2026, 11, TODAY, 40)).toEqual({
      text: "Kasım'dan 40 puan iyi",
      note: 'ayın ilk 21 günü karşılaştırıldı',
    });
  });

  test('önceki dönemde takip yoksa null', () => {
    const habit = makeHabit({ createdOn: '2026-12-01' });
    expect(getMonthComparison([habit], 2026, 11, TODAY, 40)).toBeNull();
    expect(getYearComparison([habit], 2026, TODAY, 40)).toBeNull();
  });
});

test('Türkçe ekler', () => {
  expect(withAccusative(73)).toBe("73'ünü");
  expect(withAccusative(100)).toBe("100'ünü");
  expect(withAccusative(40)).toBe("40'ını");
});

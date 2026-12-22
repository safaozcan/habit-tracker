import { getWeekdayBars, formatTick } from '../charts';
import { weekdayLabels } from '../dates';
import { formatWeekdays } from '../goals';
import { setLanguage, t, tp } from '../i18n';
import {
  describeDay,
  describeMonth,
  getMonthComparison,
  getYearComparison,
  type MonthSummary,
} from '../periodSummary';
import { getRemaining } from '../records';
import { doneOn, makeHabit } from '../testHabit';

const TODAY = '2026-12-21';

afterEach(() => setLanguage('tr'));

describe('Türkçe çıktı', () => {
  test('gün ve ay özetleri', () => {
    expect(describeDay({ day: '2026-12-12', done: 2, tracked: 3 }, TODAY)).toBe(
      "12 Aralık: 3 alışkanlıktan 2'si yapıldı",
    );
    expect(describeDay({ day: '2026-12-30', done: 0, tracked: 0 }, TODAY)).toBe('30 Aralık: henüz gelmedi');
    const month: MonthSummary = { month: 2, percent: 74, tracked: 31, active: 22, isFuture: false };
    expect(describeMonth(month)).toBe("Mart: 31 günün 22'sinde en az bir alışkanlık, hedeflerin %74'ü");
  });

  test('yıl karşılaştırması', () => {
    const habit = makeHabit({ createdOn: '2025-01-01', done: doneOn('2025-03-01') });
    expect(getYearComparison([habit], 2026, TODAY, 90)?.text).toBe("2025'ten 90 puan iyi");
  });

  test('küçük metinler', () => {
    expect(formatTick(12000)).toBe('12 bin');
    expect(formatWeekdays([5, 6])).toBe('Hafta sonu');
    expect(weekdayLabels('narrow')).toEqual(['P', 'S', 'Ç', 'P', 'C', 'C', 'P']);
    const habit = makeHabit({ dailyTarget: 8, partial: { [TODAY]: 5 } });
    expect(getRemaining(habit, TODAY)).toBe('3 bardak kaldı');
  });
});

describe('İngilizce çıktı', () => {
  beforeEach(() => setLanguage('en'));

  test('gün ve ay özetleri', () => {
    expect(describeDay({ day: '2026-12-12', done: 2, tracked: 3 }, TODAY)).toBe(
      'December 12: 2 of 3 habits done',
    );
    expect(describeDay({ day: '2026-12-12', done: 0, tracked: 1 }, TODAY)).toBe(
      'December 12: 1 habit not done',
    );
    const month: MonthSummary = { month: 2, percent: 74, tracked: 31, active: 22, isFuture: false };
    expect(describeMonth(month)).toBe('March: at least one habit on 22 of 31 days, 74% of goals');
  });

  test('karşılaştırma ve not', () => {
    const habit = makeHabit({ createdOn: '2026-11-01', done: doneOn('2026-11-25') });
    expect(getMonthComparison([habit], 2026, 11, TODAY, 40)).toEqual({
      text: '40 points better than November',
      note: 'Only the first 21 days of each month are compared',
    });
    expect(getMonthComparison([habit], 2026, 11, TODAY, 1)?.text).toBe('1 point better than November');
  });

  test('küçük metinler', () => {
    expect(formatTick(12000)).toBe('12k');
    expect(formatWeekdays([5, 6])).toBe('Weekends');
    expect(formatWeekdays([0, 2, 4])).toBe('Mon, Wed, Fri');
    expect(getWeekdayBars({})[0].name).toBe('Monday');
    const habit = makeHabit({ dailyTarget: 8, partial: { [TODAY]: 5 } });
    expect(getRemaining(habit, TODAY)).toBe('3 glasses left');
  });

  test('ekranda büyük harfle başlayan sözcük kalıpları', () => {
    expect(t('detail.pickItem', { item: 'exercise' })).toBe('Select exercise');
    expect(t('detail.addItem', { item: 'exercise' })).toBe('+ Add exercise');
    expect(t('item.rowLabel', { n: 1, row: 'set' })).toBe('Set 1');
    expect(tp('card.weekProgress', 3, { value: '3/5' })).toBe('This week: 3/5 days');
  });
});

test('tr: büyük harfli yer tutucu ilk harfi büyütür, satır etiketi küçük kalır', () => {
  expect(t('detail.pickItem', { item: 'hareket' })).toBe('Hareket seç');
  expect(t('detail.addItem', { item: 'hareket' })).toBe('+ Hareket ekle');
  expect(t('item.rowLabel', { n: 1, row: 'set' })).toBe('1. set');
});

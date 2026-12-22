import { formatAmount, parseAmount } from '../amount';
import { dayName, formatDate, formatLong, formatMonthYear, monthNames, weekdayLabels } from '../dates';
import { setLanguage, tp } from '../i18n';

// Hermes (iPhone) Intl'in parçalarını eksik uygular; çalışma anında Intl'e hiç dokunulmamalı.
const realIntl = globalThis.Intl;

beforeEach(() => {
  // @ts-expect-error Intl bilerek kaldırılıyor
  globalThis.Intl = undefined;
});
afterEach(() => {
  globalThis.Intl = realIntl;
  setLanguage('tr');
});

describe('Intl olmadan', () => {
  it('Türkçe tarih, gün ve ay adları', () => {
    expect(formatLong('2026-12-19')).toBe('19 Aralık Cumartesi');
    expect(formatDate('2026-12-19')).toBe('19 Aralık 2026');
    expect(formatMonthYear(11, 2026)).toBe('Aralık 2026');
    expect(weekdayLabels('narrow')).toEqual(['P', 'S', 'Ç', 'P', 'C', 'C', 'P']);
    expect(dayName(0, 'short')).toBe('Paz');
    expect(monthNames()).toHaveLength(12);
  });

  it('İngilizce tarih ve gün adları', () => {
    setLanguage('en');
    expect(formatLong('2026-12-19')).toBe('Saturday, December 19');
    expect(weekdayLabels('short')[0]).toBe('Mon');
  });

  it('miktar ayraçları', () => {
    expect(formatAmount(1250.5)).toBe('1.250,5');
    expect(parseAmount('1.250,5')).toBe(1250.5);
    setLanguage('en');
    expect(formatAmount(1250.5)).toBe('1,250.5');
    expect(parseAmount('1,250.5')).toBe(1250.5);
  });

  it('çoğul seçimi', () => {
    setLanguage('en');
    expect(tp('common.days', 1)).toBe('1 day');
    expect(tp('common.days', 3)).toBe('3 days');
  });
});

describe('çoğul seçimi Intl.PluralRules kullanmaz', () => {
  it('PluralRules çağrılırsa test düşer', () => {
    const PluralRules = jest.fn(() => {
      throw new Error('kullanılmamalı');
    });
    globalThis.Intl = { PluralRules } as unknown as typeof Intl;
    setLanguage('en');
    expect(tp('common.days', 2)).toBe('2 days');
    expect(PluralRules).not.toHaveBeenCalled();
  });
});

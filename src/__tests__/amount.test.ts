import { formatAmount, parseAmount } from '../amount';
import { setLanguage } from '../i18n';

afterEach(() => setLanguage('tr'));

describe('tr', () => {
  test('parseAmount', () => {
    expect(parseAmount('1.250,5')).toBe(1250.5);
    expect(parseAmount('2.5')).toBe(2.5);
    expect(parseAmount('2,5')).toBe(2.5);
    expect(parseAmount('8.000')).toBe(8000);
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });

  test('formatAmount', () => {
    expect(formatAmount(8000)).toBe('8.000');
    expect(formatAmount(2.5)).toBe('2,5');
  });
});

describe('en', () => {
  beforeEach(() => setLanguage('en'));

  test('parseAmount', () => {
    expect(parseAmount('2,5')).toBe(2.5);
    expect(parseAmount('2.5')).toBe(2.5);
    expect(parseAmount('1,250.5')).toBe(1250.5);
    expect(parseAmount('8,000')).toBe(8000);
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });

  test('formatAmount', () => {
    expect(formatAmount(8000)).toBe('8,000');
    expect(formatAmount(2.5)).toBe('2.5');
  });
});

import en from '../i18n/locales/en.json';
import tr from '../i18n/locales/tr.json';
import { getShortSummary } from '../records';
import { doneOn, makeHabit } from '../testHabit';

/** Küçük yazı 375 puanlık ekranda bu uzunluğa kadar tek satıra sığar. */
const MAX_LENGTH = 46;

/** Ekranda satır olarak durmayanlar: uyarı pencereleri, ekran okuyucu metinleri, arama sözcükleri */
const NOT_A_LINE = /(Message(Unit|Records)?|NoReminders|Label|Hint|keywords)$|^summary\.(day|month)[A-Z]\w*(Done|Planned|Tracked|Tracking|Yet)$/;

test.each([
  ['tr', tr],
  ['en', en],
])('%s metinleri tek satıra sığar', (_, messages) => {
  const long = Object.entries(messages)
    .filter(([key]) => !NOT_A_LINE.test(key))
    .flatMap(([key, value]) => (typeof value === 'string' ? [value] : Object.values(value)).map((text) => [key, String(text)]))
    .filter(([, text]) => text.replace(/\{[^}]*\}/g, '00').length > MAX_LENGTH);
  expect(long).toEqual([]);
});

describe('karttaki kısa özet', () => {
  const day = '2026-12-01';

  test('uzun kayıtta ilk iki bilgi kalır', () => {
    const habit = makeHabit({
      done: doneOn(day),
      details: { [day]: { template: 'walk', values: { steps: 9000, distance: 6, duration: 72 } } },
    });
    expect(getShortSummary(habit, day)?.split(' · ')).toHaveLength(2);
  });

  test('kayıt yoksa null', () => {
    expect(getShortSummary(makeHabit({}), day)).toBeNull();
  });
});

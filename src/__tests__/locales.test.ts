import { LANGUAGES } from '../i18n/languages';
import tr from '../i18n/locales/tr.json';

type Value = string | string[] | Record<string, string>;

const kind = (value: Value) => (typeof value === 'string' ? 'string' : Array.isArray(value) ? 'list' : 'plural');

/** "{name}" ve "{n|possessive}" içindeki ad kümesi; "{Name}" büyük harfli biçim "name" sayılır. */
function placeholders(value: Value): string[] {
  const texts = typeof value === 'string' ? [value] : Array.isArray(value) ? value : Object.values(value);
  const names = new Set<string>();
  for (const text of texts) {
    for (const match of text.matchAll(/\{(\w+)(?:\|\w+)?\}/g)) names.add(match[1].charAt(0).toLowerCase() + match[1].slice(1));
  }
  return [...names].sort();
}

describe.each(LANGUAGES)('$id', (entry) => {
  const lang = entry.id;
  const messages = entry.messages as Record<string, Value>;

  it('tr ile aynı anahtarlara ve türlere sahip, fazladan anahtarı yok', () => {
    expect(Object.keys(messages).sort()).toEqual(Object.keys(tr).sort());
    for (const key of Object.keys(tr)) {
      expect(kind(messages[key])).toBe(kind((tr as Record<string, Value>)[key]));
    }
  });

  it('yer tutucu adları tr ile aynı', () => {
    for (const key of Object.keys(tr)) {
      expect({ key, names: placeholders(messages[key]) }).toEqual({
        key,
        names: placeholders((tr as Record<string, Value>)[key]),
      });
    }
  });

  it('çoğul nesnesinde other var, diğer anahtarlar dilin kategorilerinden', () => {
    const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories as string[];
    for (const [key, value] of Object.entries(messages)) {
      if (kind(value) !== 'plural') continue;
      const object = value as Record<string, string>;
      expect({ key, hasOther: 'other' in object }).toEqual({ key, hasOther: true });
      for (const category of Object.keys(object)) {
        expect({ key, ok: categories.includes(category) }).toEqual({ key, ok: true });
      }
    }
  });

  it('tarih listeleri 12 ay ve 7 gün içerir', () => {
    expect(messages['dates.months']).toHaveLength(12);
    for (const key of ['dates.weekdaysLong', 'dates.weekdaysShort', 'dates.weekdaysNarrow']) {
      expect({ key, length: (messages[key] as string[]).length }).toEqual({ key, length: 7 });
    }
  });

  it('çoğul işlevi Intl.PluralRules ile uyumlu', () => {
    const rules = new Intl.PluralRules(lang);
    for (let n = 0; n <= 120; n++) {
      expect({ n, category: entry.plural(n) }).toEqual({ n, category: rules.select(n) });
    }
  });

  it('hiçbir değer boş değil', () => {
    for (const [key, value] of Object.entries(messages)) {
      const texts = typeof value === 'string' ? [value] : Array.isArray(value) ? value : Object.values(value);
      expect({ key, empty: texts.length === 0 || texts.some((text) => text.trim() === '') }).toEqual({
        key,
        empty: false,
      });
    }
  });
});

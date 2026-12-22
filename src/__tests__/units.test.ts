import { allForms, setLanguage } from '../i18n';
import { fold, isTimesUnit, normalizeUnit, unitId, unitLabel, UNIT_IDS } from '../units';

afterEach(() => setLanguage('tr'));

describe('unitId', () => {
  it('kimliği ve herhangi bir dildeki adı tanır', () => {
    expect(unitId('kez')).toBe('times');
    expect(unitId('times')).toBe('times');
    expect(unitId(' Times ')).toBe('times');
    expect(unitId('sayfa')).toBe('page');
    expect(unitId('pages')).toBe('page');
  });

  it('büyük harfli yazımı (I/İ dahil) tanır', () => {
    expect(unitId('MINUTE')).toBe('minute');
    expect(unitId('TIMES')).toBe('times');
    expect(unitId('SAYFA')).toBe('page');
    expect(unitId('ADIM')).toBe('step');
    expect(unitId('DAKİKA')).toBe('minute');
  });

  it('katlanmış hiçbir biçim iki birime çıkmaz', () => {
    const seen = new Map<string, string>();
    for (const id of UNIT_IDS) {
      for (const form of [id, ...allForms(`unit.${id}`)]) {
        const key = fold(form);
        expect(seen.get(key) ?? id).toBe(id);
        seen.set(key, id);
      }
    }
  });

  it('bilinmeyen birimde null döner', () => {
    expect(unitId('tekrar')).toBeNull();
  });

  it('eski Türkçe kayıtların hepsini tanır', () => {
    const legacy = ['adet', 'kez', 'dakika', 'saat', 'metre', 'km', 'adım', 'kilo', 'gram', 'litre', 'bardak', 'sayfa'];
    expect(legacy.map(unitId)).toEqual([...UNIT_IDS]);
  });
});

describe('unitLabel', () => {
  it('İngilizcede tekil ve çoğul yazar', () => {
    setLanguage('en');
    expect(unitLabel('kez', 5)).toBe('times');
    expect(unitLabel('sayfa', 5)).toBe('pages');
    expect(unitLabel('sayfa', 1)).toBe('page');
  });

  it('Türkçede kimliği Türkçe yazar', () => {
    expect(unitLabel('page', 5)).toBe('sayfa');
  });

  it('bilinmeyen birimi olduğu gibi döner', () => {
    expect(unitLabel('tekrar')).toBe('tekrar');
  });
});

describe('normalizeUnit', () => {
  it('bilinen birimin kimliğini, yoksa kırpılmış metni döner', () => {
    expect(normalizeUnit(' Sayfa ')).toBe('page');
    expect(normalizeUnit('  tekrar ')).toBe('tekrar');
  });
});

describe('isTimesUnit', () => {
  it('kez ve times için doğrudur', () => {
    expect(isTimesUnit('kez')).toBe(true);
    expect(isTimesUnit('times')).toBe(true);
    expect(isTimesUnit('sayfa')).toBe(false);
  });
});

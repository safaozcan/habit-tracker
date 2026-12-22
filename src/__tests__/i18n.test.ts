import {
  allLanguages,
  getLanguage,
  resolveLanguage,
  setLanguage,
  subscribeLanguage,
  t,
  tl,
  tp,
} from '../i18n';

afterEach(() => setLanguage('tr'));

describe('resolveLanguage', () => {
  it('sistem seçiminde desteklenen ilk telefon dilini alır', () => {
    expect(resolveLanguage('system', ['de', 'tr'])).toBe('tr');
  });

  it('bölge kodunu atar', () => {
    expect(resolveLanguage('system', ['en-GB'])).toBe('en');
    expect(resolveLanguage('system', ['tr-TR'])).toBe('tr');
  });

  it('desteklenmeyen ya da boş dilde İngilizceye döner', () => {
    expect(resolveLanguage('system', ['de'])).toBe('en');
    expect(resolveLanguage('system', [null])).toBe('en');
    expect(resolveLanguage('system', [])).toBe('en');
  });

  it('açık seçimi olduğu gibi kullanır', () => {
    expect(resolveLanguage('tr', ['en'])).toBe('tr');
  });
});

describe('t', () => {
  it('yer tutucuyu doldurur, eksik parametreyi olduğu gibi bırakır', () => {
    setLanguage('en');
    expect(t('summary.doneOfTracked', { done: 3, tracked: 5 })).toBe('3 of 5 habits done');
    expect(t('summary.doneOfTracked', { done: 3 })).toBe('3 of {tracked} habits done');
  });

  it("tr'de biçimlendiriciyi uygular", () => {
    expect(t('summary.doneOfTracked', { done: 73, tracked: 100 })).toBe(
      "100 alışkanlıktan 73'ü yapıldı",
    );
  });

  it("kayıtlı biçimlendirici yoksa değeri düz yazar (en)", () => {
    setLanguage('en');
    expect(t('summary.doneOfTracked', { done: 73, tracked: 100 })).toContain('73 of 100');
  });
});

describe('tp', () => {
  it('en: tekil ve çoğul seçer', () => {
    setLanguage('en');
    expect(tp('common.days', 1)).toBe('1 day');
    expect(tp('common.days', 5)).toBe('5 days');
  });

  it("tr: one yoksa other kullanılır", () => {
    expect(tp('common.days', 1)).toBe('1 gün');
    expect(tp('common.days', 5)).toBe('5 gün');
  });
});

describe('tl ve allLanguages', () => {
  it('liste döndürür', () => {
    expect(tl('dates.weekdaysShort')).toHaveLength(7);
    expect(tl('dates.weekdaysShort')[0]).toBe('Pzt');
    setLanguage('en');
    expect(tl('dates.weekdaysShort')[0]).toBe('Mon');
  });

  it('bütün dillerde arama yapar', () => {
    expect(allLanguages((lang) => lang)).toEqual(['tr', 'en']);
  });
});

describe('setLanguage', () => {
  it('abonelere tam bir kez haber verir, aynı dilde vermez', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeLanguage(listener);
    setLanguage('en');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getLanguage()).toBe('en');
    setLanguage('en');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    setLanguage('tr');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('eksik anahtar', () => {
  it("dilde yoksa tr değerine düşer, anahtar adını döndürmez", () => {
    jest.resetModules();
    jest.doMock('../i18n/locales/en.json', () => ({ __esModule: true, default: {} }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const isolated = require('../i18n');
    isolated.setLanguage('en');
    expect(isolated.t('language.system')).toBe('Sistem');
    jest.dontMock('../i18n/locales/en.json');
  });
});

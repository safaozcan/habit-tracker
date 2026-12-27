import { setLanguage } from '../i18n';
import en from '../i18n/locales/en.json';
import tr from '../i18n/locales/tr.json';
import { habitName, resolvePresetId } from '../habitName';
import { OLD_PRESET_NAMES } from '../i18n/legacy';
import {
  getPresetTemplate,
  HABIT_PRESETS,
  isSkipAmountPreset,
  PRESET_CATEGORIES,
  presetName,
  presetUnit,
  searchPresets,
} from '../presets';
import { unitId, unitLabel } from '../units';

afterEach(() => setLanguage('tr'));

const messages = { tr, en } as Record<string, Record<string, unknown>>;

describe('hazır alışkanlık kimlikleri', () => {
  it('tekil, küçük harfli kebab-case', () => {
    const ids = HABIT_PRESETS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(['tr', 'en'])('%s: her birinin adı, anahtar kelimeleri ve kategorisi var', (lang) => {
    for (const item of HABIT_PRESETS) {
      expect(typeof messages[lang][`preset.${item.id}.name`]).toBe('string');
      expect(typeof messages[lang][`preset.${item.id}.keywords`]).toBe('string');
    }
    for (const category of PRESET_CATEGORIES) {
      expect(typeof messages[lang][`presetCategory.${category.id}`]).toBe('string');
    }
  });

  it.each(['tr', 'en'])('%s: adlar kısadır ve birbirinden farklıdır', (lang) => {
    const names = HABIT_PRESETS.map((item) => messages[lang][`preset.${item.id}.name`] as string);
    expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(names.length);
    for (const name of names) expect(name.length).toBeLessThanOrEqual(28);
  });

  it('birimleri bilinen birim kimlikleridir; para birimi hariç', () => {
    for (const item of HABIT_PRESETS) {
      if (item.unit === 'currency') continue;
      expect(unitId(item.unit)).toBe(item.unit);
    }
    expect(HABIT_PRESETS.filter((item) => item.unit === 'currency').map((item) => item.id)).toEqual([
      'save-money',
    ]);
  });

  it('para birimi kimlik olarak tanınmaz, hazırdan oluşturulunca etkin dildeki düz metin olur', () => {
    expect(unitId('lira')).toBeNull();
    expect(unitId('dollars')).toBeNull();
    const money = HABIT_PRESETS.find((item) => item.id === 'save-money')!;
    expect(presetUnit(money)).toBe('lira');
    setLanguage('en');
    expect(presetUnit(money)).toBe('dollars');
    expect(presetUnit(HABIT_PRESETS.find((item) => item.id === 'run')!)).toBe('km');
    setLanguage('tr');
    // Kaydedilmiş metin dil değişince de aynı kalır.
    expect(unitLabel('dollars')).toBe('dollars');
  });
});

describe('hazır gelen ayarlar', () => {
  const byId = (id: string) => HABIT_PRESETS.find((item) => item.id === id);

  it('su içme günde 8 bardak hedefle gelir', () => {
    expect(byId('drink-more-water')).toMatchObject({ unit: 'glass', dailyTarget: 8, skipAmount: false });
  });

  it.each([
    ['water-first-thing', 'glass'],
    ['take-vitamins', 'piece'],
    ['take-medication', 'piece'],
  ])('%s tek dokunuşla işaretlenir, birimi hazır durur', (id, unit) => {
    expect(byId(id)).toMatchObject({ unit, skipAmount: true });
  });
});

describe('habitName', () => {
  it('hazır kimlik etkin dildeki adı verir', () => {
    expect(habitName({ name: 'Kitap oku', presetId: 'read-book' })).toBe('Kitap oku');
    setLanguage('en');
    expect(habitName({ name: 'Kitap oku', presetId: 'read-book' })).toBe('Read a book');
  });

  it('kimlik yoksa ya da bilinmiyorsa kayıtlı adı verir', () => {
    setLanguage('en');
    expect(habitName({ name: 'Kitap oku' })).toBe('Kitap oku');
    expect(habitName({ name: 'Eski ad', presetId: 'silinmis-hazir' })).toBe('Eski ad');
  });
});

describe('presetName', () => {
  it('bilinmeyen kimlikte null döner', () => {
    expect(presetName('read-book')).toBe('Kitap oku');
    expect(presetName('yok')).toBeNull();
  });
});

describe('resolvePresetId', () => {
  it('yalnızca büyük harf ya da boşluk farkıyla yazılan ad kimliği korur', () => {
    expect(resolvePresetId('read-book', 'kitap oku ')).toBe('read-book');
    expect(resolvePresetId('read-book', 'KİTAP OKU')).toBe('read-book');
  });

  it('başka dilde yazılmış hazır ad da kimliği korur', () => {
    setLanguage('en');
    expect(resolvePresetId('read-book', 'Kitap oku')).toBe('read-book');
    expect(resolvePresetId('read-book', 'Read a book')).toBe('read-book');
    expect(resolvePresetId('read-book', 'Roman oku')).toBeUndefined();
  });

  it('ad değişirse kimlik düşer', () => {
    expect(resolvePresetId('read-book', 'Roman oku')).toBeUndefined();
  });

  it('kimlik yoksa ya da bilinmiyorsa undefined döner', () => {
    expect(resolvePresetId(undefined, 'Kitap oku')).toBeUndefined();
    expect(resolvePresetId('yok', 'Kitap oku')).toBeUndefined();
  });

  it('etkin dildeki adı karşılaştırır', () => {
    setLanguage('en');
    expect(resolvePresetId('read-book', 'read a BOOK')).toBe('read-book');
  });
});

describe('searchPresets', () => {
  it('İngilizcede etkin dildeki ad ve anahtar kelimelerde arar', () => {
    setLanguage('en');
    expect(searchPresets('book').map((item) => item.id)).toContain('read-book');
    expect(searchPresets('kitap')).toEqual([]);
  });

  it('Türkçede harf büyüklüğüne ve Türkçe harflere bakmaz', () => {
    expect(searchPresets('KİTAP').map((item) => item.id)).toContain('read-book');
    expect(searchPresets('sinav').map((item) => item.id)).toContain('study');
  });

  it('adı kısaltılan alışkanlık eski adındaki kelimelerle de bulunur', () => {
    expect(searchPresets('karbonhidrat').map((item) => item.id)).toEqual(['slow-carb-diet']);
    setLanguage('en');
    expect(searchPresets('stand up').map((item) => item.id)).toContain('good-posture');
  });

  it('boş aramada hepsini döner', () => {
    expect(searchPresets('  ')).toEqual(HABIT_PRESETS);
  });
});

describe('eski kayıtların eşleşmesi', () => {
  it.each(['tr', 'en'] as const)('%s: Türkçe adla tanınır', (lang) => {
    setLanguage(lang);
    expect(isSkipAmountPreset('Alkol içme')).toBe(true);
    expect(isSkipAmountPreset('Kitap oku')).toBe(false);
    expect(isSkipAmountPreset("6.30'da kalk")).toBe(true);
    expect(getPresetTemplate('Kitap oku', 'sayfa')).toBe('reading');
    expect(getPresetTemplate('Koş', 'km')).toBe('run');
    expect(getPresetTemplate('Kitap oku', 'dakika')).toBe('amount');
  });

  it('adı kısaltılan alışkanlığın eski kaydı eski adıyla tanınır', () => {
    for (const id of Object.keys(OLD_PRESET_NAMES)) expect(presetName(id)).not.toBe(OLD_PRESET_NAMES[id]);
    expect(isSkipAmountPreset('Yavaş karbonhidrat diyeti yap')).toBe(true);
    expect(getPresetTemplate('Meditasyon yap', 'dakika')).toBe('meditation');
    expect(getPresetTemplate('Daha çok su iç', 'bardak')).toBe('water');
  });

  it('sonradan tek dokunuşa dönenlerin eski kaydı miktarlı kalır', () => {
    for (const name of ['Vitamin al', 'İlacını al', 'Güne su içerek başla']) {
      expect(isSkipAmountPreset(name)).toBe(false);
    }
    expect(getPresetTemplate('Güne su içerek başla', 'bardak')).toBe('water');
  });

  it('İngilizce adı eski kayıt saymaz', () => {
    expect(isSkipAmountPreset("Don't drink alcohol")).toBe(false);
  });
});

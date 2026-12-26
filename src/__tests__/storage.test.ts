import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  initialLanguageChoice,
  loadHabits,
  loadHiddenParts,
  loadLanguageChoice,
  loadStoredLanguageChoice,
  removeFromBackups,
  saveHabits,
  saveHiddenParts,
  saveLanguageChoice,
} from '../storage';
import { setLanguage } from '../i18n';
import { makeHabit } from '../testHabit';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const KEY = 'habits.v1';
const store = (habits: unknown) => AsyncStorage.setItem(KEY, JSON.stringify(habits));

beforeEach(() => AsyncStorage.clear());

// 1797710211992 → Aralık 2026
const FIRST_VERSION = {
  id: '1797710211992-zzv50a',
  name: 'Kitap oku',
  emoji: '📚',
  color: '#4A90D9',
  done: { '2026-12-19': true, '2026-12-20': 12 },
};

test('kayıt yoksa liste boştur', async () => {
  expect(await loadHabits()).toEqual([]);
});

test('ilk sürümün kaydı kayıpsız dönüşür ve önce yedeklenir', async () => {
  await store([FIRST_VERSION]);
  const [habit] = await loadHabits();
  expect(habit).toMatchObject({ unit: 'kez', skipAmount: false, weeklyTarget: 7 });
  expect(habit.done).toEqual({ '2026-12-19': 1, '2026-12-20': 12 });
  expect(habit.createdOn).toMatch(/^2026-12-\d\d$/);
  expect(JSON.parse((await AsyncStorage.getItem('habits.v1.backup'))!)).toEqual([FIRST_VERSION]);
});

test('eski "kez" birimi dil İngilizce iken de miktar sormamaya dönüşür', async () => {
  setLanguage('en');
  try {
    await store([{ ...FIRST_VERSION, name: 'Alkol içme', unit: 'kez' }]);
    const [habit] = await loadHabits();
    expect(habit.skipAmount).toBe(true);
    expect(habit.unit).toBe('kez');
  } finally {
    setLanguage('tr');
  }
});

test('eski "quit" alanı miktar sormamaya dönüşür', async () => {
  await store([{ ...FIRST_VERSION, quit: true }]);
  const [habit] = await loadHabits();
  expect(habit.skipAmount).toBe(true);
  expect(habit).not.toHaveProperty('quit');
});

test('tek satırlık eski hareket, setlere ayrılır ve önce yedeklenir', async () => {
  const exercises = [{ name: 'Squat', sets: 3, reps: 10, weight: 60 }];
  await store([
    makeHabit({
      template: 'strength',
      done: { '2026-12-19': 1800 },
      details: { '2026-12-19': { template: 'strength', values: { exercises: exercises as never } } },
    }),
  ]);
  const [habit] = await loadHabits();
  const set = { reps: 10, weight: 60 };
  expect(habit.details?.['2026-12-19'].values.exercises).toEqual([
    { name: 'Squat', sets: [set, set, set] },
  ]);
  expect(await AsyncStorage.getItem('habits.v1.backup2')).not.toBeNull();
});

test('güncel kayıt yazılıp okununca aynı kalır', async () => {
  const habit = makeHabit({ done: { '2026-12-19': 2.5 }, dailyTarget: 8, details: {} });
  await saveHabits([habit]);
  expect(await loadHabits()).toEqual([habit]);
});

test('bozuk veri boş liste sayılmaz, hata verir', async () => {
  await AsyncStorage.setItem(KEY, '{bozuk');
  await expect(loadHabits()).rejects.toThrow();
});

test('tamamen silinen alışkanlık yedekten de çıkar', async () => {
  await store([FIRST_VERSION]);
  await loadHabits();
  await removeFromBackups(FIRST_VERSION.id);
  expect(await AsyncStorage.getItem('habits.v1.backup')).toBe('[]');
});

test('kaydedilen dil seçimi geri okunur', async () => {
  await saveLanguageChoice('en');
  expect(await loadLanguageChoice()).toBe('en');
});

test('dil seçimi kayıtsız ya da geçersizse sistemdir', async () => {
  expect(await loadLanguageChoice()).toBe('system');
  await AsyncStorage.setItem('language.v1', 'xx');
  expect(await loadLanguageChoice()).toBe('system');
});

test('ilk açılışta dil seçimi: alışkanlığı olan ama seçimi olmayan Türkçe kalır', async () => {
  expect(await loadStoredLanguageChoice()).toBeNull();
  expect(initialLanguageChoice(null, true)).toBe('tr');
  expect(initialLanguageChoice(null, false)).toBe('system');
  expect(initialLanguageChoice('en', true)).toBe('en');
  expect(initialLanguageChoice('system', true)).toBe('system');
  await saveLanguageChoice('en');
  expect(await loadStoredLanguageChoice()).toBe('en');
});

test('açıkça seçilen Sistem seçimi korunur, alışkanlık olsa da', async () => {
  await saveLanguageChoice('system');
  const stored = await loadStoredLanguageChoice();
  expect(stored).toBe('system');
  expect(initialLanguageChoice(stored, true)).toBe('system');
});

test('eski hazır alışkanlığın detay türü dil İngilizce iken de bulunur', async () => {
  setLanguage('en');
  try {
    await store([{ ...FIRST_VERSION, unit: 'sayfa' }]);
    const [habit] = await loadHabits();
    expect(habit.template).toBe('reading');
    expect(habit.presetId).toBe('read-book');
  } finally {
    setLanguage('tr');
  }
});

describe('hazır kimliği olmayan eski kayıtlar', () => {
  test('adı hazır alışkanlığınkiyle aynıysa kimliği eklenir, kayıtlı ad korunur', async () => {
    await store([{ ...FIRST_VERSION, name: '  kitap OKU ' }]);
    const [habit] = await loadHabits();
    expect(habit.presetId).toBe('read-book');
    expect(habit.name).toBe('  kitap OKU ');
  });

  test('başka dildeki hazır adla da eşleşir', async () => {
    await store([{ ...FIRST_VERSION, name: 'Read a book' }]);
    expect((await loadHabits())[0].presetId).toBe('read-book');
  });

  test('adı sonradan kısaltılan hazır alışkanlık eski adıyla tanınır', async () => {
    await store([{ ...FIRST_VERSION, name: 'Daha çok su iç' }]);
    expect((await loadHabits())[0].presetId).toBe('drink-more-water');
  });

  test.each(['Su iç', 'Gym', 'Podcast'])('kendi yazılan kısa ad kimlik almaz: %s', async (name) => {
    await store([{ ...FIRST_VERSION, name }]);
    expect((await loadHabits())[0].presetId).toBeUndefined();
  });

  test('kendi yazılan ad kimlik almaz', async () => {
    await store([{ ...FIRST_VERSION, name: 'Bahçeyi sula' }]);
    expect((await loadHabits())[0].presetId).toBeUndefined();
  });

  test('var olan kimlik değişmez', async () => {
    await store([{ ...FIRST_VERSION, name: 'Kitap oku', presetId: 'drink-more-water' }]);
    expect((await loadHabits())[0].presetId).toBe('drink-more-water');
  });
});

test('kart ayarına dokunulmadıysa günler gizlidir, açılınca açık kalır', async () => {
  expect(await loadHiddenParts()).toEqual(['days']);
  await saveHiddenParts([]);
  expect(await loadHiddenParts()).toEqual([]);
});

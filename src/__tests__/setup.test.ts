import AsyncStorage from '@react-native-async-storage/async-storage';

import { addDays, isDone } from '../dates';
import { setLanguage } from '../i18n';
import { habitName } from '../habitName';
import { getSampleHabit } from '../sampleHabit';
import { getStreak, getWeeklyStreak } from '../stats';
import { loadSetupDone, needsSetup, openLanguageChoice, saveSetupDone } from '../storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(() => AsyncStorage.clear());

describe('ilk kurulum', () => {
  test('yalnızca kaydı olmayan ve kurulumu bitirmemiş kişiye görünür', () => {
    expect(needsSetup(false, 0)).toBe(true);
    expect(needsSetup(false, 1)).toBe(false);
    expect(needsSetup(true, 0)).toBe(false);
    expect(needsSetup(true, 3)).toBe(false);
  });

  test('bitirildiği saklanır', async () => {
    expect(await loadSetupDone()).toBe(false);
    await saveSetupDone();
    expect(await loadSetupDone()).toBe(true);
  });

  test('kayıt okunamazsa bitmiş sayılır; kimse ikinci kez görmez', async () => {
    jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('okunamadı'));
    expect(await loadSetupDone()).toBe(true);
  });
});

describe('açılışta dil seçimi', () => {
  test('yeni kişide alışkanlık eklendikten sonra da telefonun dili izlenir', async () => {
    expect(await openLanguageChoice(false)).toBe('system');
    expect(await openLanguageChoice(true)).toBe('system');
  });

  test('dil özelliğinden önceki kullanıcı Türkçe kalır', async () => {
    expect(await openLanguageChoice(true)).toBe('tr');
    expect(await openLanguageChoice(false)).toBe('tr');
  });
});

describe('örnek kart', () => {
  // Haftanın her gününde aynı seriler görünsün.
  test.each([0, 1, 2, 3, 4, 5, 6])('4 gün ve 2 haftalık seri gösterir (%i)', (offset) => {
    const today = addDays('2026-12-21', offset);
    const habit = getSampleHabit(today);
    expect(getStreak(habit, today)).toBe(4);
    expect(getWeeklyStreak(habit, today)).toBe(2);
    expect(isDone(habit.done, today)).toBe(true);
  });

  test('adı etkin dildedir', () => {
    const habit = getSampleHabit('2026-12-26');
    expect(habitName(habit)).toBe('Kitap oku');
    setLanguage('en');
    try {
      expect(habitName(habit)).not.toBe('Kitap oku');
    } finally {
      setLanguage('tr');
    }
  });
});

import AsyncStorage from '@react-native-async-storage/async-storage';

import { createBackup, readBackup, type Settings } from '../backup';
import { keepBeforeRestore, removeFromBackups, type Habit } from '../storage';
import { makeHabit } from '../testHabit';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(() => AsyncStorage.clear());

const SETTINGS: Settings = {
  themeMode: 'dark',
  language: 'en',
  palette: 'lavanta',
  hiddenParts: ['week', 'days'],
};

/** Bütün alanları dolu alışkanlıklar */
const HABITS: Habit[] = [
  makeHabit({
    id: '1797710211992-a',
    name: 'Ağırlık kaldır',
    presetId: 'lift-weights',
    unit: 'kg',
    template: 'strength',
    weeklyTarget: 3,
    weekdays: [0, 2, 4],
    goalHistory: [{ until: '2026-12-06', weeklyTarget: 2 }],
    pauses: [{ from: '2026-12-08', to: '2026-12-10' }, { from: '2026-12-20' }],
    reminder: { 0: '08:00', 2: '19:30' },
    done: { '2026-12-07': 1240 },
    details: {
      '2026-12-07': {
        template: 'strength',
        values: {
          type: 'Push',
          duration: 55,
          exercises: [{ name: 'Kablo çekiş', sets: [{ reps: 10, weight: 62.5 }, { reps: 8 }] }],
        },
      },
    },
    muscles: { 'Kablo çekiş': 'back' },
    notes: { '2026-12-08': 'Dinlendim 😴' },
  }),
  makeHabit({
    id: '1797710211993-b',
    dailyTarget: 8,
    dailyTargetHistory: [{ until: '2026-12-01', dailyTarget: 6 }, { until: '2026-12-05' }],
    quickAdd: 0,
    savingsGoal: 1000,
    reminder: '20:00',
    partial: { '2026-12-07': 5 },
    deletedOn: '2026-12-22',
    hidden: true,
  }),
];

const backup = () => createBackup(HABITS, SETTINGS, '2026-12-23');
const read = (change: (file: any) => void) => {
  const file = JSON.parse(backup());
  change(file);
  return readBackup(JSON.stringify(file));
};
const INVALID = { ok: false, reason: 'invalid' };

test('alınan yedek geri okununca alışkanlıklar ve ayarlar aynıdır', () => {
  const result = readBackup(backup());
  if (!result.ok) throw new Error(result.reason);
  expect(result.backup.createdOn).toBe('2026-12-23');
  expect(result.backup.settings).toEqual(SETTINGS);
  expect(result.backup.habits).toEqual([HABITS[0], { ...HABITS[1], details: {} }]);
});

test('dosyanın başına eklenen işaret (BOM) okumayı bozmaz', () => {
  expect(readBackup(`\uFEFF${backup()}`).ok).toBe(true);
});

test('eski biçimdeki kayıt dönüştürülür', () => {
  const result = read((file) => {
    file.habits = [
      { id: '1797710211992-zzv50a', name: 'Kitap oku', emoji: '📚', color: '#4A90D9', done: { '2026-12-19': true } },
      {
        ...file.habits[0],
        details: {
          '2026-12-07': { template: 'strength', values: { exercises: [{ name: 'Squat', sets: 2, reps: 5, weight: 80 }] } },
        },
      },
    ];
  });
  if (!result.ok) throw new Error(result.reason);
  expect(result.backup.habits[0]).toMatchObject({ unit: 'kez', weeklyTarget: 7, done: { '2026-12-19': 1 } });
  expect(result.backup.habits[1].details?.['2026-12-07'].values.exercises).toEqual([
    { name: 'Squat', sets: [{ reps: 5, weight: 80 }, { reps: 5, weight: 80 }] },
  ]);
});

test('yedek olmayan dosyalar reddedilir', () => {
  for (const text of ['', 'merhaba', 'null', '[]', '{}', '{"habits":[]}', backup().slice(0, -20)]) {
    expect(readBackup(text)).toEqual(INVALID);
  }
});

test('daha yeni sürümün yedeği ayrı bir nedenle reddedilir', () => {
  expect(read((file) => (file.version = 2))).toEqual({ ok: false, reason: 'newer' });
});

test.each<[string, (habit: any) => void]>([
  ['adı yok', (habit) => delete habit.name],
  ['günleri yok', (habit) => delete habit.done],
  ['rengi geçersiz', (habit) => (habit.color = 'mavi')],
  ['detay türü bilinmiyor', (habit) => (habit.template = 'dans')],
  ['gün anahtarı geçersiz', (habit) => (habit.done = { '2026-02-31': 1 })],
  ['miktarı sayı değil', (habit) => (habit.done = { '2026-12-01': 'çok' })],
  ['haftalık hedefi aralık dışı', (habit) => (habit.weeklyTarget = 9)],
  ['günleri aralık dışı', (habit) => (habit.weekdays = [7])],
  ['saati geçersiz', (habit) => (habit.reminder = '25:00')],
  ['arası bozuk', (habit) => (habit.pauses = [{ to: '2026-12-01' }])],
  ['detayı bozuk', (habit) => (habit.details = { '2026-12-01': { template: 'strength', values: { exercises: [null] } } })],
  ['notu metin değil', (habit) => (habit.notes = { '2026-12-01': 3 })],
])('bozuk kayıt reddedilir: %s', (_, change) => {
  expect(read((file) => change(file.habits[0]))).toEqual(INVALID);
});

test('aynı kimlik iki kez geçerse reddedilir', () => {
  expect(read((file) => (file.habits[1].id = file.habits[0].id))).toEqual(INVALID);
});

test('tanınmayan ayarlar atlanır, alışkanlıklar yine yüklenir', () => {
  const result = read((file) => (file.settings = { themeMode: 'mor', palette: 'yok', language: 'xx', hiddenParts: 'days' }));
  expect(result).toMatchObject({ ok: true, backup: { settings: {} } });
  if (result.ok) expect(result.backup.settings).toEqual({});
  expect(read((file) => delete file.settings).ok).toBe(true);
});

test('geri yüklemeden önceki kayıtlar saklanır; kalıcı silinen oradan da çıkar', async () => {
  const kept = async () => JSON.parse((await AsyncStorage.getItem('habits.v1.beforeRestore')) ?? 'null');
  await keepBeforeRestore([]);
  expect(await kept()).toBeNull();
  await keepBeforeRestore(HABITS);
  await keepBeforeRestore([]);
  expect(await kept()).toEqual(HABITS);
  await removeFromBackups(HABITS[1].id);
  expect(await kept()).toEqual([HABITS[0]]);
});

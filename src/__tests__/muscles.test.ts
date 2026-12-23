import { setLanguage, tl } from '../i18n';
import { muscleOf, presetMuscle } from '../muscles';
import { getDetailAmount, setRecord } from '../records';
import { makeHabit } from '../testHabit';
import type { Details } from '../templates';

afterEach(() => setLanguage('tr'));

test('hazır hareketlerin hepsinin kas grubu iki dilde de bilinir ve aynıdır', () => {
  setLanguage('tr');
  const turkish = tl('template.strength.exercises.options').map(presetMuscle);
  setLanguage('en');
  const english = tl('template.strength.exercises.options').map(presetMuscle);
  expect(turkish).toHaveLength(26);
  expect(turkish).not.toContain(undefined);
  expect(english).toEqual(turkish);
});

test('kendi hareketinde seçilen grup kullanılır, seçilmediyse yoktur', () => {
  expect(muscleOf('Kablo Çekişi', { 'kablo cekisi': 'back' })).toBe('back');
  expect(muscleOf('Kablo Çekişi')).toBeUndefined();
});

test('hareketsiz eski toplam, tür ve süre eklenince kaybolmaz', () => {
  const details = (values: Details['values']): Details => ({ template: 'strength', values });
  const day = '2026-12-20';
  let habit = makeHabit({ template: 'strength', unit: 'kg', done: { [day]: 4000 } });
  const save = (next: Details) => {
    const amount = getDetailAmount(habit, day, next);
    habit = setRecord(habit, day, { amount, details: next });
    return amount;
  };
  expect(save(details({ type: 'Push' }))).toBe(4000);
  expect(save(details({ type: 'Push', duration: 60 }))).toBe(4000);
  expect(save(details({ exercises: [{ name: 'Squat', sets: [{ reps: 5, weight: 100 }] }] }))).toBe(500);
  expect(save(details({ type: 'Push' }))).toBe(0);
});

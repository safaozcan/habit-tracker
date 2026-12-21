import { setNote } from '../records';
import { makeHabit } from '../testHabit';

const DAY = '2026-12-21';

test('not kırpılarak kaydedilir, boş not kaydı siler', () => {
  const noted = setNote(makeHabit(), DAY, '  Yağmur vardı\n');
  expect(noted.notes).toEqual({ [DAY]: 'Yağmur vardı' });
  expect(setNote(noted, DAY, '   ').notes).toEqual({});
});

test('not günü yapıldı saymaz ve diğer günlere dokunmaz', () => {
  const habit = makeHabit({ done: { '2026-12-20': 2 }, notes: { '2026-12-20': 'İyi geçti' } });
  const noted = setNote(habit, DAY, 'Dinlendim');
  expect(noted.done).toEqual(habit.done);
  expect(noted.notes).toEqual({ '2026-12-20': 'İyi geçti', [DAY]: 'Dinlendim' });
});

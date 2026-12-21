import { addAmount, getQuickStep } from '../quickAdd';
import { makeHabit } from '../testHabit';

const DAY = '2026-12-21';

describe('hızlı ekleme adımı', () => {
  test('seçilmediyse yalnızca bardakla ölçülende 1', () => {
    expect(getQuickStep(makeHabit(), DAY)).toBe(1);
    expect(getQuickStep(makeHabit({ unit: 'sayfa' }), DAY)).toBeNull();
  });

  test('seçilen adım geçerlidir, 0 kapatır', () => {
    expect(getQuickStep(makeHabit({ unit: 'sayfa', quickAdd: 10 }), DAY)).toBe(10);
    expect(getQuickStep(makeHabit({ quickAdd: 0 }), DAY)).toBeNull();
  });

  test('miktar sorulmayan ve listeyle girilen türlerde yoktur', () => {
    expect(getQuickStep(makeHabit({ skipAmount: true, quickAdd: 1 }), DAY)).toBeNull();
    expect(getQuickStep(makeHabit({ template: 'strength', quickAdd: 1 }), DAY)).toBeNull();
  });
});

describe('ekleme', () => {
  test('boş günü başlatır, dolu günün üstüne ekler', () => {
    expect(addAmount(makeHabit(), DAY, 1)).toEqual({ amount: 1 });
    expect(addAmount(makeHabit({ done: { [DAY]: 0.1 } }), DAY, 0.2)).toEqual({ amount: 0.3 });
  });

  test('detay girilmiş günde diğer alanlar korunur', () => {
    const habit = makeHabit({
      template: 'reading',
      unit: 'sayfa',
      done: { [DAY]: 20 },
      details: { [DAY]: { template: 'reading', values: { pages: 20, book: 'Tutunamayanlar' } } },
    });
    expect(addAmount(habit, DAY, 10)).toEqual({
      amount: 30,
      details: { template: 'reading', values: { pages: 30, book: 'Tutunamayanlar' } },
    });
  });
});

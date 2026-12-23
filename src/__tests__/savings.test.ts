import { getBuckets } from '../charts';
import { getGrowth, getProgress } from '../savings';

const TODAY = '2026-12-23';

test('kalan, son 90 günün hızına göre tahmin edilir', () => {
  // 20 günde 1000: günde 50, kalan 1000 için 20 gün
  const series = { '2026-12-04': 400, '2026-12-15': 600 };
  expect(getProgress(series, 2000, TODAY)).toEqual({
    total: 1000,
    ratio: 0.5,
    reached: null,
    finish: '2027-01-12',
  });
});

test('90 günden eski birikim toplama girer, hıza girmez', () => {
  const series = { '2026-01-01': 5000, '2026-12-23': 900 };
  // Günde 10, kalan 100
  expect(getProgress(series, 6000, TODAY)).toMatchObject({ total: 5900, finish: '2027-01-02' });
  expect(getProgress({ '2026-01-01': 5000 }, 6000, TODAY).finish).toBeNull();
});

test('yeni başlayana, kayıt yokken ve çok uzak hedefte tahmin yapılmaz', () => {
  expect(getProgress({ '2026-12-20': 500 }, 1000, TODAY).finish).toBeNull();
  expect(getProgress({}, 1000, TODAY)).toEqual({ total: 0, ratio: 0, reached: null, finish: null });
  expect(getProgress({ '2026-12-01': 1 }, 1_000_000, TODAY).finish).toBeNull();
});

test('hedefe ulaşılan gün, kuruşlu toplamda da doğru', () => {
  const series = { '2026-12-01': 0.1, '2026-12-02': 0.2, '2026-12-03': 5 };
  expect(getProgress(series, 0.3, TODAY)).toMatchObject({ ratio: 1, reached: '2026-12-02', finish: null });
});

test('büyüme önceki dönemden devreder, geleceği ve birikimden öncesini çizmez', () => {
  const series = { '2026-10-05': 100, '2026-12-02': 50 };
  const months = getGrowth(series, getBuckets(2026, null), '2026-12-23');
  expect(months.map(({ index, value }) => [index, value])).toEqual([[9, 100], [10, 100], [11, 150]]);
  const days = getGrowth(series, getBuckets(2026, 11), '2026-12-03');
  expect(days.map(({ value }) => value)).toEqual([100, 150, 150]);
});

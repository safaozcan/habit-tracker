import { smoothPath } from '../curve';

test('eğri komşu noktaların aralığından taşmaz', () => {
  const points = [
    { x: 0, y: 10 }, { x: 10, y: 10 }, { x: 11, y: 90 }, { x: 40, y: 20 }, { x: 50, y: 21 },
  ];
  const segments = smoothPath(points).split(' C ').slice(1).map((part) => part.split(' ').map(Number));
  expect(segments).toHaveLength(4);
  segments.forEach(([, y1, , y2], i) => {
    const [low, high] = [points[i].y, points[i + 1].y].sort((a, b) => a - b);
    for (const y of [y1, y2]) {
      expect(y).toBeGreaterThanOrEqual(low);
      expect(y).toBeLessThanOrEqual(high);
    }
  });
});

test('tek nokta ve boş liste hata vermez', () => {
  expect(smoothPath([{ x: 5, y: 7 }])).toBe('M 5 7');
  expect(smoothPath([])).toBe('');
});

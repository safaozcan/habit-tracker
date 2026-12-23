export type Point = { x: number; y: number };

/**
 * Noktalardan geçen yumuşak eğrinin SVG yolu. Tekdüze (monoton) kübik olduğu için iki nokta
 * arasında onların üstüne ya da altına taşmaz; olmayan bir değer göstermez.
 */
export function smoothPath(points: Point[]): string {
  if (points.length === 0) return '';
  const slopes = points.slice(1).map((b, i) => (b.y - points[i].y) / (b.x - points[i].x));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0] ?? 0;
    if (i === points.length - 1) return slopes[i - 1];
    const [a, b] = [slopes[i - 1], slopes[i]];
    // Yön değişen noktada düz; değilse harmonik ortalama
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const n = (value: number) => Math.round(value * 100) / 100;
  return points.slice(1).reduce((path, b, i) => {
    const a = points[i];
    const third = (b.x - a.x) / 3;
    const first = `${n(a.x + third)} ${n(a.y + tangents[i] * third)}`;
    const second = `${n(b.x - third)} ${n(b.y - tangents[i + 1] * third)}`;
    return `${path} C ${first} ${second} ${n(b.x)} ${n(b.y)}`;
  }, `M ${n(points[0].x)} ${n(points[0].y)}`);
}

import { contrast, getCardColors, getHabitColors, resolveHabitColor } from '../habitColors';
import { DEFAULT_PALETTE_ID, getCheckColors, getPalette, PALETTES } from '../palettes';
import { OLD_HABIT_COLORS } from '../oldHabitColors';
import { HABIT_COLORS } from '../theme';

/** İki rengin gözle görülen uzaklığı (OKLab, 0-100) */
function distance(a: string, b: string): number {
  const toLab = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  };
  const other = toLab(b);
  return 100 * Math.hypot(...toLab(a).map((value, i) => value - other[i]));
}

function closest(colors: string[]): number {
  return Math.min(...colors.flatMap((a, i) => colors.slice(i + 1).map((b) => distance(a, b))));
}

const hexes = (id: string) => getHabitColors(getPalette(id)).map(({ hex }) => hex);

test('temalar', () => {
  expect(PALETTES.map(({ id }) => id)).toEqual([
    'nane', 'bulut', 'gece', 'toprak', 'lavanta', 'limon', 'makaron', 'gokkusagi',
  ]);
});

describe.each(PALETTES)('$id', (palette) => {
  const colors = getHabitColors(palette);

  test('20 ayrı rengi var', () => {
    expect(colors).toHaveLength(20);
    expect(new Set(colors.map(({ hex }) => hex)).size).toBe(20);
    expect(new Set(colors.map(({ id }) => id)).size).toBe(20);
    for (const { hex } of colors) expect(hex).toMatch(/^#[0-9A-F]{6}$/);
  });

  test('hazır renklerin karşılıkları paletin renkleridir', () => {
    if (!palette.baseColors) return;
    expect(palette.baseColors).toHaveLength(HABIT_COLORS.length);
    for (const id of palette.baseColors) expect(colors.map((color) => color.id)).toContain(id);
  });

  test('renkler birbirine Makarondakilerden daha yakın değil', () => {
    expect(closest(colors.map(({ hex }) => hex))).toBeGreaterThanOrEqual(closest(hexes('makaron')));
  });

  test.each(colors)('$id kartı okunur', ({ hex }) => {
    const { theme, fill, mark, onMark } = getCardColors(hex, palette);
    expect(theme.card).toBe(hex);
    for (const ground of [hex, fill]) {
      expect(contrast(ground, theme.text)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(ground, theme.muted)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(mark, onMark)).toBeGreaterThanOrEqual(4.5);
    // Onay düğmesi kartın üstünde seçilir.
    expect(contrast(getCheckColors(palette, theme.dark).color, hex)).toBeGreaterThanOrEqual(3);
  });

  test.each(['light', 'dark'] as const)('%s görünümü okunur', (mode) => {
    const theme = palette[mode];
    const check = palette.check[mode];
    // Koyu kartlı Gece, açık görünümde de koyudur.
    expect(theme.dark).toBe(mode === 'dark' || palette.darkCards === true);
    expect(contrast(theme.text, theme.background)).toBeGreaterThanOrEqual(7);
    expect(contrast(theme.muted, theme.card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.muted, theme.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.onAccent, theme.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.danger, theme.card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(check.onColor, check.color)).toBeGreaterThanOrEqual(4.5);
  });
});

test('temalar ilk bakışta ayrılır: zeminleri birbirine yakın değil', () => {
  expect(closest(PALETTES.map(({ light }) => light.background))).toBeGreaterThanOrEqual(4);
  expect(closest(PALETTES.map(({ dark }) => dark.background))).toBeGreaterThanOrEqual(2.5);
});

test('tema değişince hazır alışkanlıkların en çok biri benzer renkte kalır', () => {
  // Bulut, Lavanta ve Limon'da birer beyaza yakın kart vardır.
  for (const [i, a] of PALETTES.entries()) {
    for (const b of PALETTES.slice(i + 1)) {
      const similar = HABIT_COLORS.filter(
        ({ hex }) => distance(resolveHabitColor(hex, a), resolveHabitColor(hex, b)) < 4.5,
      );
      expect({ themes: `${a.id}-${b.id}`, ok: similar.length <= 1 }).toEqual({ themes: `${a.id}-${b.id}`, ok: true });
    }
  }
});

test('Makaron değişmedi', () => {
  const { light, dark } = getPalette('makaron');
  expect([light.background, light.accent, dark.background, dark.card]).toEqual(['#FFF5DD', '#F4C6D3', '#17121A', '#221B25']);
  expect(hexes('makaron').slice(0, 3)).toEqual(['#F4C6D3', '#EBA3B4', '#F8D5DC']);
  expect(hexes('makaron').slice(-2)).toEqual(['#D2BFAE', '#C9CDDB']);
  expect(getCardColors('#F4C6D3', getPalette('makaron')).fill).toBe('#ee9eb5');
});

test('kaldırılan temanın kayıtlı seçimi varsayılana döner', () => {
  for (const id of ['gul', 'seftali']) expect(getPalette(id).id).toBe(DEFAULT_PALETTE_ID);
});

test('eski 8 renkle kaydedilen alışkanlıklar her temada ayrı renk alır, tema dönünce renk geri gelir', () => {
  for (const palette of PALETTES) {
    const resolved = HABIT_COLORS.map(({ hex }) => resolveHabitColor(hex, palette));
    expect(new Set(resolved).size).toBe(HABIT_COLORS.length);
  }
  const night = getPalette('gece');
  // Hazır alışkanlıklar paletin birbirinden en ayrı renklerini alır.
  const [, blue, , , orange] = HABIT_COLORS;
  expect(resolveHabitColor(blue.hex, night)).toBe('#5B3FD0');
  expect(resolveHabitColor(orange.hex, night)).toBe('#8E2A7B');
  expect(resolveHabitColor(blue.hex, getPalette('makaron'))).toBe('#F8BFA9');
  const [first] = hexes('makaron');
  expect(hexes('gece')).toContain(resolveHabitColor(first, night));
  expect(resolveHabitColor(first, getPalette('makaron'))).toBe(first);
});

test('paletlerin eski renkleriyle kaydedilen alışkanlıklar her temada ayrı renk alır', () => {
  expect(OLD_HABIT_COLORS).toHaveLength(PALETTES.length - 1);
  for (const old of OLD_HABIT_COLORS) {
    expect(new Set(old).size).toBe(20);
    for (const palette of PALETTES) {
      const resolved = old.map((hex) => resolveHabitColor(hex, palette));
      for (const hex of resolved) expect(hexes(palette.id)).toContain(hex);
      expect(new Set(resolved).size).toBe(20);
    }
  }
});

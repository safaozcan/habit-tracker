import { PALETTES, type HabitColor, type Palette } from './palettes';
import { HABIT_COLORS, type Theme } from './theme';

/** Palette göre alışkanlık için seçilebilecek renkler */
export function getHabitColors(palette: Palette): HabitColor[] {
  return palette.habitColors ?? HABIT_COLORS;
}

function toRgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/**
 * Alışkanlığın kayıtlı renginin seçili paletteki karşılığı. Palette yoksa kendi listesindeki
 * sırasına en yakın sıradaki renk seçilir. Yalnızca gösterim içindir; kayıtlı renk değişmez,
 * böylece eski palete dönünce ilk renk geri gelir.
 */
export function resolveHabitColor(hex: string, palette: Palette): string {
  const target = getHabitColors(palette);
  if (target.some((item) => item.hex === hex)) return hex;

  const source = [HABIT_COLORS, ...PALETTES.map(getHabitColors)].find((list) =>
    list.some((item) => item.hex === hex),
  );
  if (source) {
    const index = source.findIndex((item) => item.hex === hex);
    return target[Math.round((index / (source.length - 1)) * (target.length - 1))].hex;
  }

  // Hiçbir listede olmayan eski bir renk: gözle en yakını.
  const rgb = toRgb(hex);
  const distance = (item: HabitColor) =>
    toRgb(item.hex).reduce((sum, value, i) => sum + (value - rgb[i]) ** 2, 0);
  return target.reduce((best, item) => (distance(item) < distance(best) ? item : best)).hex;
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Renkli bir zeminin üstünde temanın hangi rengi okunuyorsa o */
export function readableOn(color: string, theme: Theme): string {
  return contrast(color, theme.text) >= contrast(color, theme.card) ? theme.text : theme.card;
}

export type CardColors = {
  /** Kartın içinde kullanılacak tema */
  theme: Theme;
  /** Onay dairesi, çubuk gibi dolu işaretler ve onların üstündeki yazı */
  mark: string;
  onMark: string;
  /** Kartın içindeki emoji kutusu ve ilerleme çubuğunun boş kısmı */
  tint: string;
  track: string;
  /** Alışkanlık rengindeki kutunun, renkli olmayan bir zemindeki hâli */
  badge: string;
};

/**
 * Alışkanlık kartının renkleri. Kendi alışkanlık renkleri olan paletlerde renk kartın zeminidir
 * ve üstündeki her şey açık temanın koyu yazı rengiyle çizilir (koyu modda da).
 */
export function getCardColors(color: string, palette: Palette, theme: Theme): CardColors {
  if (!palette.habitColors) {
    return {
      theme,
      mark: color,
      onMark: readableOn(color, theme),
      tint: color + '26',
      track: color + '33',
      badge: color + '26',
    };
  }
  const ink = palette.light.text;
  return {
    theme: {
      ...palette.light,
      card: color,
      muted: ink,
      subtle: ink + '1F',
      accent: ink,
      onAccent: color,
    },
    mark: ink,
    onMark: color,
    tint: palette.light.card + '99',
    track: ink + '26',
    badge: color,
  };
}

import { t, type MessageKey } from './i18n';
import { OLD_HABIT_COLORS } from './oldHabitColors';
import { PALETTES, type HabitColor, type Palette } from './palettes';
import { HABIT_COLORS, type Theme } from './theme';

/** Palette göre alışkanlık için seçilebilecek renkler */
export function getHabitColors(palette: Palette): HabitColor[] {
  return palette.habitColors;
}

/** Rengin etkin dildeki adı */
export function colorName(color: HabitColor): string {
  return t(`color.${color.id}` as MessageKey);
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

  const baseId = palette.baseColors?.[HABIT_COLORS.findIndex((item) => item.hex === hex)];
  const base = target.find((item) => item.id === baseId);
  if (base) return base.hex;

  const lists = [HABIT_COLORS, ...PALETTES.map(getHabitColors)].map((list) => list.map((item) => item.hex));
  const source = [...lists, ...OLD_HABIT_COLORS].find((list) => list.includes(hex));
  if (source) {
    const index = source.indexOf(hex);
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

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Renkli bir zeminin üstünde temanın hangi rengi okunuyorsa o */
export function readableOn(color: string, theme: Theme): string {
  return contrast(color, theme.text) >= contrast(color, theme.card) ? theme.text : theme.card;
}

/** a'dan b'ye doğru karışım; amount 0 ise a, 1 ise b */
function mix(a: string, b: string, amount: number): string {
  const [from, to] = [toRgb(a), toRgb(b)];
  return (
    '#' +
    from
      .map((value, i) => Math.round(value + (to[i] - value) * amount))
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('')
  );
}

export type HeatColor = { color: string; onColor: string };

/**
 * Takvimdeki yoğunluk renkleri, boştan tama 5 kademe. Paletin vurgu renginden türetilir:
 * açık temada koyulaşarak, koyu temada parlaklaşarak artar.
 */
export function getHeatColors(theme: Theme): HeatColor[] {
  const { card, text, accent, onAccent } = theme;
  const steps = theme.dark
    ? [0.24, 0.42, 0.7, 1].map((amount) => mix(card, accent, amount))
    : [mix(card, accent, 0.7), ...[0.2, 0.6, 0.9].map((amount) => mix(accent, onAccent, amount))];
  return [mix(card, text, 0.07), ...steps].map((color) => ({
    color,
    onColor: readableOn(color, theme),
  }));
}

/** Renk tonu (0-360), doygunluk ve açıklıktan (0-1) hex */
function fromHsl(hue: number, saturation: number, lightness: number): string {
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const value =
      lightness -
      saturation * Math.min(lightness, 1 - lightness) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = toRgb(hex).map((value) => value / 255);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [lightness, range] = [(max + min) / 2, max - min];
  if (range === 0) return [0, 0, lightness];
  const hue =
    max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [hue * 60, range / (1 - Math.abs(2 * lightness - 1)), lightness];
}

/** Bundan açık renkler pasteldir. */
const PASTEL_LIGHTNESS = 0.72;

/**
 * Kartın dolan kısmı: aynı tonun koyusu. Pasteli yalnızca koyultmak çamurlaştırdığı için canlısı kullanılır;
 * mat ve koyu renkler kendi doygunluğunda kalır.
 */
function getFill(card: string, text: string): string {
  const [hue, saturation, lightness] = toHsl(card);
  const vivid = lightness > PASTEL_LIGHTNESS ? Math.max(saturation, 0.7) : saturation;
  let fill = card;
  for (let step = 0.02; step < 0.4; step += 0.01) {
    const next = fromHsl(hue, vivid, Math.max(lightness - step, 0));
    if (contrast(next, text) < 4.5) break;
    fill = next;
    if (contrast(fill, card) >= 1.35) break;
  }
  return fill;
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
  /** Kartın günlük hedefe göre dolan kısmı */
  fill: string;
  /** Alışkanlık rengindeki kutunun, renkli olmayan bir zemindeki hâli */
  badge: string;
};

/**
 * Alışkanlık kartının renkleri. Renk kartın zeminidir ve üstündeki her şey tek bir yazı rengiyle çizilir;
 * uygulamanın açık ya da koyu görünümü kartı değiştirmez.
 */
export function getCardColors(color: string, palette: Palette): CardColors {
  const base = palette.darkCards ? palette.dark : palette.light;
  const ink = base.text;
  const cardTheme = {
    ...base,
    card: color,
    muted: ink,
    subtle: ink + '1F',
    accent: ink,
    onAccent: color,
  };
  return {
    theme: cardTheme,
    mark: ink,
    onMark: color,
    tint: palette.darkCards ? ink + '26' : palette.light.card + '99',
    track: ink + '26',
    fill: getFill(color, ink),
    badge: color,
  };
}
